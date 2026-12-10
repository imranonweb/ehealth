import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*';
const MAX_INPUT_CHARS = 3000;
const MAX_BASE64_CHARS = 7500000;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const ALLOWED_ACTIONS = new Set(['explain_term', 'explain_prescription', 'explain_report']);
const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash'];

const corsHeaders = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function inferMimeType(blobType: string, path: string): string {
  const cleanType = (blobType || '').trim().toLowerCase();
  if (ALLOWED_MIME_TYPES.has(cleanType)) {
    return cleanType === 'image/jpg' ? 'image/jpeg' : cleanType;
  }
  const lowerPath = path.toLowerCase();
  if (lowerPath.endsWith('.pdf')) return 'application/pdf';
  if (lowerPath.endsWith('.png')) return 'image/png';
  if (lowerPath.endsWith('.webp')) return 'image/webp';
  if (lowerPath.endsWith('.jpg') || lowerPath.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function buildSystemInstruction(action: string, language: string): string {
  const isBangla = language === 'bn';
  const languageDirective = isBangla
    ? 'Respond in clear, compassionate, everyday Bengali (Bangla) suitable for patients in Bangladesh, keeping unavoidable clinical abbreviations or drug names in parentheses.'
    : 'Respond in clear, compassionate, everyday English.';

  const sectionTemplate = isBangla
    ? [
        'Format every response strictly using these three markdown headings (with short bullet points using "- **শিরোনাম**: বিবরণ"):',
        '### সহজ অর্থ',
        '(2-3 concise sentences explaining the core meaning in everyday Bangla.)',
        '### গুরুত্বপূর্ণ তথ্য',
        '- **মূল বিষয়**: ... (3-4 short, easy-to-scan bullet points)',
        '### চিকিৎসকের কাছে যা জানতে পারেন',
        '- ... (2 practical follow-up questions to ask the doctor)',
      ].join('\n')
    : [
        'Format every response strictly using these three markdown headings (with short bullet points using "- **Label**: explanation"):',
        '### What It Means',
        '(2-3 concise sentences explaining the core meaning in everyday language.)',
        '### Key Takeaways',
        '- **Point**: ... (3-4 short, easy-to-scan bullet points)',
        '### Questions for Your Doctor',
        '- ... (2 practical follow-up questions for the clinic visit)',
      ].join('\n');

  const taskFocus =
    action === 'explain_prescription'
      ? 'Break down medication purposes, common dosing schedules (e.g., 1+0+1 means morning and night), meal instructions, and general precautions.'
      : action === 'explain_report'
      ? 'Explain what the diagnostic laboratory parameters generally measure and what typical reference concepts mean in plain terms.'
      : 'Define the medical term, condition, or clinical abbreviation in simple patient-friendly language.';

  return [
    'You are an educational healthcare assistant for E-Health Bangladesh.',
    taskFocus,
    languageDirective,
    sectionTemplate,
    'Strict safety rules:',
    '1. Never diagnose a medical condition or claim a test result is definitively normal or abnormal without physician review.',
    '2. Never prescribe medications, change dosages, or advise stopping any prescribed treatment.',
    '3. Keep total output under 230 words, calm, warm, and well-structured.',
  ].join('\n\n');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization') || req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Unauthorized: missing bearer token' }, 401);
    }

    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Unauthorized: empty bearer token' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: 'Server authentication environment is not configured' }, 500);
    }

    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !userData?.user) {
      return jsonResponse(
        { error: `Unauthorized: ${authError?.message || 'invalid or expired session'}` },
        401
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400);
    }

    const action = typeof body.action === 'string' ? body.action : '';
    if (!ALLOWED_ACTIONS.has(action)) {
      return jsonResponse({ error: 'Unsupported action type' }, 400);
    }

    const language = body.language === 'bn' ? 'bn' : 'en';
    const rawInput = action === 'explain_term' ? body.term : body.text;
    const input = typeof rawInput === 'string' ? rawInput.trim() : '';

    const rawFile = body.fileData && typeof body.fileData === 'object' ? body.fileData : null;
    const rawStoragePath = typeof body.storagePath === 'string' ? body.storagePath.trim() : '';
    let inlinePart: { inline_data: { mime_type: string; data: string } } | null = null;

    if (rawFile && action !== 'explain_term') {
      const mimeType = typeof rawFile.mimeType === 'string' ? rawFile.mimeType.trim().toLowerCase() : '';
      const rawBase64 = typeof rawFile.base64 === 'string' ? rawFile.base64.trim() : '';
      const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/i, '');

      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return jsonResponse({ error: 'Unsupported document type. Upload JPG, PNG, WEBP, or PDF.' }, 400);
      }
      if (!cleanBase64 || cleanBase64.length > MAX_BASE64_CHARS) {
        return jsonResponse({ error: 'Attached document must be under 5 MB' }, 400);
      }

      inlinePart = {
        inline_data: {
          mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
          data: cleanBase64,
        },
      };
    } else if (rawStoragePath && action !== 'explain_term') {
      if (rawStoragePath.includes('..') || !rawStoragePath.startsWith('patients/')) {
        return jsonResponse({ error: 'Invalid medical document storage path' }, 400);
      }

      const userStorageClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const { data: blob, error: dlErr } = await userStorageClient.storage
        .from('medical-records')
        .download(rawStoragePath);

      if (dlErr || !blob) {
        console.error('[gemini-ai] Stored document download failed:', dlErr);
        if (!input) {
          return jsonResponse({ error: 'Unable to read stored prescription/report document' }, 403);
        }
      } else if (blob.size > 5 * 1024 * 1024) {
        if (!input) {
          return jsonResponse({ error: 'Stored document exceeds 5 MB AI limit' }, 400);
        }
      } else {
        const mimeType = inferMimeType(blob.type, rawStoragePath);
        if (mimeType) {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          inlinePart = {
            inline_data: {
              mime_type: mimeType,
              data: uint8ToBase64(bytes),
            },
          };
        }
      }
    }

    if (!input && !inlinePart) {
      return jsonResponse({ error: 'Input text, medical term, or prescription/report document is required' }, 400);
    }

    if (input.length > MAX_INPUT_CHARS) {
      return jsonResponse(
        { error: `Input exceeds maximum length of ${MAX_INPUT_CHARS} characters` },
        400
      );
    }

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return jsonResponse({ error: 'GEMINI_API_KEY is not configured in Supabase Secrets' }, 503);
    }

    const userPrompt =
      action === 'explain_term'
        ? `Please explain this medical term for a patient:\n\n${input}`
        : action === 'explain_prescription'
        ? inlinePart
          ? `Carefully read the attached prescription image or PDF${input ? ` along with these notes:\n${input}` : ''}. List each medication, explain what it is generally used for, translate dosing schedules (e.g., 1+0+1, BD, OD, PRN) and meal instructions into plain language without altering doses, and note any unreadable handwriting clearly.`
          : `Please explain these prescription instructions for a patient without altering doses:\n\n${input}`
        : inlinePart
          ? `Carefully read the attached diagnostic lab report image or PDF${input ? ` along with these notes:\n${input}` : ''}. Explain what the listed tests measure in plain language without diagnosing.`
          : `Please explain these diagnostic report findings for a patient without diagnosing:\n\n${input}`;

    const userParts: Array<Record<string, unknown>> = [{ text: userPrompt }];
    if (inlinePart) {
      userParts.push(inlinePart);
    }

    const requestPayload = JSON.stringify({
      system_instruction: {
        parts: [{ text: buildSystemInstruction(action, language) }],
      },
      contents: [
        {
          role: 'user',
          parts: userParts,
        },
      ],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 1024,
      },
    });

    let lastStatus = 502;
    let lastErrorText = '';
    const modelFailures: string[] = [];

    for (const model of GEMINI_MODELS) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: requestPayload,
        }
      );

      if (!geminiRes.ok) {
        lastStatus = geminiRes.status;
        lastErrorText = await geminiRes.text().catch(() => '');
        let parsedMessage = '';
        try {
          const parsedErr = JSON.parse(lastErrorText);
          parsedMessage = parsedErr?.error?.message || '';
        } catch {
          parsedMessage = '';
        }
        modelFailures.push(
          parsedMessage ? `${model} (${lastStatus}): ${parsedMessage}` : `${model} (${lastStatus})`
        );
        console.error(`[gemini-ai] ${model} failed:`, lastStatus, lastErrorText);
        if (lastStatus === 404 || lastStatus === 429 || lastStatus === 503) {
          continue;
        }
        break;
      }

      const geminiData = await geminiRes.json();
      const explanation =
        geminiData?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p?.text || '')
          .join('')
          .trim() || null;

      if (explanation) {
        return jsonResponse({
          explanation,
          model,
          disclaimer:
            'Educational assistance only. Always verify with a qualified healthcare professional.',
        });
      }
    }

    return jsonResponse(
      {
        error: modelFailures.length > 0
          ? `Upstream Gemini API error (${lastStatus}): ${modelFailures.join(' | ')}`
          : `Upstream Gemini API error (${lastStatus})`,
      },
      502
    );
  } catch (err) {
    console.error('[gemini-ai] Edge Function Error:', err);
    return jsonResponse({ error: 'Unexpected AI service error' }, 500);
  }
});
