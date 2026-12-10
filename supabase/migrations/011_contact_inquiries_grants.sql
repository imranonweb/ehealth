-- Grant explicit INSERT privileges for the public Contact inquiry form
-- and track email notification status on submitted inquiries.

ALTER TABLE public.contact_inquiries
  ADD COLUMN IF NOT EXISTS notified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS notification_error TEXT;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT INSERT ON TABLE public.contact_inquiries TO anon, authenticated;
GRANT SELECT ON TABLE public.contact_inquiries TO authenticated;
