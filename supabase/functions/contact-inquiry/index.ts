import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const corsHeaders = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Supabase service environment is not configured' }, 500);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400);
    }

    // Supports both direct frontend invocation ({ inquiryId }) and Supabase DB Webhook ({ record: { id } })
    const rawInquiryId =
      typeof body.inquiryId === 'string'
        ? body.inquiryId
        : typeof body.record?.id === 'string'
          ? body.record.id
          : '';
    const inquiryId = rawInquiryId.trim();

    if (!UUID_REGEX.test(inquiryId)) {
      return jsonResponse({ error: 'Valid inquiryId is required' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let hasNotificationColumns = true;
    let { data: inquiry, error: fetchError } = await adminClient
      .from('contact_inquiries')
      .select('id, name, email, subject, message, created_at, notified_at')
      .eq('id', inquiryId)
      .maybeSingle();

    if (fetchError && (fetchError.code === '42703' || fetchError.code === 'PGRST204' || fetchError.message?.includes('notified_at'))) {
      hasNotificationColumns = false;
      const fallbackRes = await adminClient
        .from('contact_inquiries')
        .select('id, name, email, subject, message, created_at')
        .eq('id', inquiryId)
        .maybeSingle();
      inquiry = fallbackRes.data ? { ...fallbackRes.data, notified_at: null } : null;
      fetchError = fallbackRes.error;
    }

    if (fetchError) {
      console.error('[contact-inquiry] DB lookup failed:', fetchError);
      return jsonResponse({ error: `Unable to verify inquiry record: ${fetchError.message}` }, 500);
    }

    if (!inquiry) {
      return jsonResponse({ error: 'Inquiry record not found' }, 404);
    }

    if (inquiry.notified_at) {
      return jsonResponse({ ok: true, notified: true, alreadyNotified: true });
    }

    const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim();
    const notifyTo = Deno.env.get('CONTACT_NOTIFY_EMAIL')?.trim();
    const fromEmail =
      Deno.env.get('RESEND_FROM_EMAIL')?.trim() || 'E-Health Inquiries <onboarding@resend.dev>';

    if (!resendApiKey || !notifyTo) {
      if (hasNotificationColumns) {
        await adminClient
          .from('contact_inquiries')
          .update({ notification_error: 'RESEND_API_KEY or CONTACT_NOTIFY_EMAIL is not configured in Supabase Secrets' })
          .eq('id', inquiryId);
      }
      return jsonResponse(
        { error: 'Email notification secrets are not configured', notified: false },
        503
      );
    }

    const safeName = escapeHtml(inquiry.name);
    const safeEmail = escapeHtml(inquiry.email);
    const safeSubject = escapeHtml(inquiry.subject);
    const safeMessage = escapeHtml(inquiry.message).replaceAll('\n', '<br />');

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #f8fafc; color: #0f172a; border-radius: 16px;">
        <div style="background: #059669; color: #ffffff; padding: 18px 22px; border-radius: 12px 12px 0 0;">
          <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.9;">E-Health Bangladesh</div>
          <h2 style="margin: 4px 0 0; font-size: 18px;">New Contact Inquiry Received</h2>
        </div>
        <div style="background: #ffffff; padding: 22px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
          <p style="margin: 0 0 10px;"><strong>From:</strong> ${safeName} (&lt;${safeEmail}&gt;)</p>
          <p style="margin: 0 0 14px;"><strong>Subject:</strong> ${safeSubject}</p>
          <div style="padding: 14px 16px; background: #f1f5f9; border-radius: 10px; line-height: 1.6; font-size: 14px;">
            ${safeMessage}
          </div>
          <p style="margin: 16px 0 0; font-size: 12px; color: #64748b;">
            Inquiry ID: ${inquiry.id} · Submitted at ${inquiry.created_at}<br />
            Reply directly to this email to respond to ${safeName}.
          </p>
        </div>
      </div>
    `;

    const textBody = [
      'New Contact Inquiry — E-Health Bangladesh',
      `From: ${inquiry.name} <${inquiry.email}>`,
      `Subject: ${inquiry.subject}`,
      `Inquiry ID: ${inquiry.id}`,
      '',
      inquiry.message,
    ].join('\n');

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [notifyTo],
        reply_to: inquiry.email,
        subject: `[E-Health Inquiry] ${inquiry.subject}`,
        html: htmlBody,
        text: textBody,
      }),
    });

    if (!resendRes.ok) {
      const errBody = await resendRes.text().catch(() => '');
      let resendMsg = '';
      try {
        const parsed = JSON.parse(errBody);
        resendMsg = parsed?.message || '';
      } catch {
        resendMsg = '';
      }
      console.error('[contact-inquiry] Resend API failed:', resendRes.status, errBody);
      if (hasNotificationColumns) {
        await adminClient
          .from('contact_inquiries')
          .update({ notification_error: `Resend API (${resendRes.status}): ${errBody.slice(0, 240)}` })
          .eq('id', inquiryId);
      }
      return jsonResponse(
        {
          error: resendMsg
            ? `Email delivery failed (${resendRes.status}): ${resendMsg}`
            : `Email delivery failed (${resendRes.status})`,
          notified: false,
        },
        502
      );
    }

    const resendData = await resendRes.json().catch(() => ({}));
    if (hasNotificationColumns) {
      await adminClient
        .from('contact_inquiries')
        .update({ notified_at: new Date().toISOString(), notification_error: null })
        .eq('id', inquiryId);
    }

    return jsonResponse({
      ok: true,
      notified: true,
      emailId: resendData?.id || null,
    });
  } catch (err) {
    console.error('[contact-inquiry] Unexpected error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
