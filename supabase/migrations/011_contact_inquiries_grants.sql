-- Grant explicit privileges for the public Contact inquiry form
-- and backend service_role notification delivery, plus track email notification status.

ALTER TABLE public.contact_inquiries
  ADD COLUMN IF NOT EXISTS notified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS notification_error TEXT;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT INSERT ON TABLE public.contact_inquiries TO anon, authenticated;
GRANT SELECT ON TABLE public.contact_inquiries TO authenticated;
GRANT ALL ON TABLE public.contact_inquiries TO service_role;
