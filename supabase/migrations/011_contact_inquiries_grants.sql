-- Grant explicit INSERT privileges for the public Contact inquiry form
-- (RLS policies in 009_security_and_clinical_integrity.sql enforce field length bounds
--  and restrict SELECT access strictly to admin accounts).

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT INSERT ON TABLE public.contact_inquiries TO anon, authenticated;
GRANT SELECT ON TABLE public.contact_inquiries TO authenticated;
