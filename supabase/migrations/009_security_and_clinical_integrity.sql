-- ═══════════════════════════════════════════════════════════
-- E-Health Platform — Migration 009: Security & Clinical Integrity
-- ═══════════════════════════════════════════════════════════
-- Hardens authentication/role integrity, closes consent bypasses,
-- enables walk-in patients without email, adds structured lab results,
-- admission-linked discharge prescriptions, inpatient discharge RPC,
-- contact inquiries persistence, and automatic clinical audit logs.
-- ═══════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────
-- 1. SCHEMA HARDENING & CLINICAL COLUMNS
-- ───────────────────────────────────────────────────────────

-- Allow walk-in patients without an email address (fixes 23502 crash)
ALTER TABLE public.profiles ALTER COLUMN email DROP NOT NULL;

-- Organizations require verification rather than defaulting to TRUE
ALTER TABLE public.organizations ALTER COLUMN is_verified SET DEFAULT false;

-- Preserve audit logs if an actor profile is deleted; track target patient
ALTER TABLE public.audit_logs ALTER COLUMN actor_user_id DROP NOT NULL;
ALTER TABLE public.audit_logs
  DROP CONSTRAINT IF EXISTS audit_logs_actor_user_id_fkey,
  ADD CONSTRAINT audit_logs_actor_user_id_fkey
    FOREIGN KEY (actor_user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS target_patient_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_target_patient
  ON public.audit_logs (target_patient_id, created_at DESC);

-- Prevent cascading deletion of clinical histories if an organization is removed
ALTER TABLE public.hospital_visits
  DROP CONSTRAINT IF EXISTS hospital_visits_hospital_id_fkey,
  ADD CONSTRAINT hospital_visits_hospital_id_fkey
    FOREIGN KEY (hospital_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;

ALTER TABLE public.diagnostic_reports
  DROP CONSTRAINT IF EXISTS diagnostic_reports_diagnostics_organization_id_fkey,
  ADD CONSTRAINT diagnostic_reports_diagnostics_organization_id_fkey
    FOREIGN KEY (diagnostics_organization_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;

-- Enforce valid discharge date order
ALTER TABLE public.hospital_visits
  DROP CONSTRAINT IF EXISTS check_visit_dates,
  ADD CONSTRAINT check_visit_dates
    CHECK (discharge_date IS NULL OR discharge_date >= admission_date);

-- Link discharge prescriptions to hospital visits
ALTER TABLE public.prescriptions
  ADD COLUMN IF NOT EXISTS visit_id UUID REFERENCES public.hospital_visits(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_prescriptions_visit ON public.prescriptions (visit_id);

-- Structured lab parameters & reference ranges for diagnostic reports
ALTER TABLE public.diagnostic_reports
  ADD COLUMN IF NOT EXISTS test_results JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Contact inquiry persistence (replaces simulated frontend submission)
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  subject    TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contact_inquiries_insert_public" ON public.contact_inquiries;
CREATE POLICY "contact_inquiries_insert_public"
  ON public.contact_inquiries FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(trim(name)) >= 2
    AND length(trim(email)) >= 5
    AND length(trim(subject)) >= 2
    AND length(trim(message)) >= 5
  );

DROP POLICY IF EXISTS "contact_inquiries_select_admin" ON public.contact_inquiries;
CREATE POLICY "contact_inquiries_select_admin"
  ON public.contact_inquiries FOR SELECT
  TO authenticated
  USING (public.get_my_role() = 'admin');


-- ───────────────────────────────────────────────────────────
-- 2. ROLE & IDENTITY INTEGRITY TRIGGERS
-- ───────────────────────────────────────────────────────────

-- Fix broken role-integrity trigger (never rely on current_user inside SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.enforce_profile_role_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.role IS DISTINCT FROM NEW.role THEN
    IF auth.uid() IS NOT NULL
       OR COALESCE(current_setting('request.jwt.claim.role', true), '') NOT IN ('service_role', '') THEN
      RAISE EXCEPTION 'Security violation: Account roles cannot be modified by the user.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Prevent patients from overwriting patient_identifier, is_registered, or registered_at
CREATE OR REPLACE FUNCTION public.enforce_patient_profile_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL THEN
    IF OLD.patient_identifier IS DISTINCT FROM NEW.patient_identifier
       OR OLD.is_registered IS DISTINCT FROM NEW.is_registered
       OR OLD.registered_at IS DISTINCT FROM NEW.registered_at THEN
      RAISE EXCEPTION 'Security violation: Immutable patient identity fields cannot be modified.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_patient_profile_integrity ON public.patient_profiles;
CREATE TRIGGER trg_patient_profile_integrity
  BEFORE UPDATE ON public.patient_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_patient_profile_integrity();


-- ───────────────────────────────────────────────────────────
-- 3. LOCK DOWN SIGNUP & EXPLICIT WALK-IN CLAIMING
-- ───────────────────────────────────────────────────────────

-- Public self-signup ALWAYS creates a 'patient' account and never auto-links
-- walk-in records via unverified ILIKE/phone/email matches.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_full_name      TEXT;
  v_phone          TEXT;
  v_gender         gender_type;
  v_dob            DATE;
  v_new_profile_id UUID;
BEGIN
  v_full_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), '');
  v_phone     := NULLIF(regexp_replace(trim(COALESCE(NEW.raw_user_meta_data->>'phone', '')), '[\s\-()]', '', 'g'), '');

  BEGIN
    v_gender := NULLIF(trim(NEW.raw_user_meta_data->>'gender'), '')::gender_type;
  EXCEPTION WHEN OTHERS THEN
    v_gender := NULL;
  END;

  BEGIN
    v_dob := NULLIF(trim(NEW.raw_user_meta_data->>'date_of_birth'), '')::DATE;
  EXCEPTION WHEN OTHERS THEN
    v_dob := NULL;
  END;

  INSERT INTO public.profiles (
    auth_user_id,
    role,
    full_name,
    email,
    phone,
    gender,
    date_of_birth
  ) VALUES (
    NEW.id,
    'patient',
    v_full_name,
    NEW.email,
    v_phone,
    v_gender,
    v_dob
  )
  ON CONFLICT (auth_user_id) DO NOTHING
  RETURNING id INTO v_new_profile_id;

  IF v_new_profile_id IS NOT NULL THEN
    INSERT INTO public.patient_profiles (profile_id, is_registered, registered_at)
    VALUES (v_new_profile_id, TRUE, now())
    ON CONFLICT (profile_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- Restore strict patient-only INSERT policy & require authentication for provider directory reads
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth_user_id = auth.uid() AND role = 'patient');

DROP POLICY IF EXISTS "profiles_select_provider_identities" ON public.profiles;
CREATE POLICY "profiles_select_provider_identities"
  ON public.profiles FOR SELECT
  USING (auth.uid() IS NOT NULL AND role IN ('doctor', 'hospital', 'diagnostics'));


-- Explicit walk-in claiming RPC: requires exact match on Health ID, normalized phone, AND DOB
CREATE OR REPLACE FUNCTION public.claim_walkin_patient_record(
  p_patient_identifier TEXT,
  p_phone              TEXT,
  p_date_of_birth      DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_my_profile_id UUID;
  v_my_role       user_role;
  v_clean_id      TEXT;
  v_clean_phone   TEXT;
  v_walkin_id     UUID;
BEGIN
  v_my_profile_id := public.get_my_profile_id();
  v_my_role       := public.get_my_role();

  IF v_my_profile_id IS NULL OR v_my_role != 'patient' THEN
    RAISE EXCEPTION 'Access denied: Authenticated patient account required.';
  END IF;

  v_clean_id    := upper(trim(COALESCE(p_patient_identifier, '')));
  v_clean_phone := regexp_replace(trim(COALESCE(p_phone, '')), '[\s\-()]', '', 'g');

  IF v_clean_id = '' OR v_clean_phone = '' OR p_date_of_birth IS NULL THEN
    RAISE EXCEPTION 'Health ID, phone number, and date of birth are all required to claim a walk-in record.';
  END IF;

  SELECT p.id INTO v_walkin_id
  FROM   public.profiles p
  JOIN   public.patient_profiles pp ON pp.profile_id = p.id
  WHERE  p.auth_user_id IS NULL
    AND  pp.is_registered = FALSE
    AND  upper(pp.patient_identifier) = v_clean_id
    AND  regexp_replace(trim(COALESCE(p.phone, '')), '[\s\-()]', '', 'g') = v_clean_phone
    AND  p.date_of_birth = p_date_of_birth
  LIMIT 1;

  IF v_walkin_id IS NULL THEN
    RAISE EXCEPTION 'No matching unregistered walk-in record found with the provided Health ID, phone, and date of birth.';
  END IF;

  -- Migrate clinical records, relationships, and documents into the caller's registered profile
  UPDATE public.hospital_visits    SET patient_id = v_my_profile_id WHERE patient_id = v_walkin_id;
  UPDATE public.prescriptions      SET patient_id = v_my_profile_id WHERE patient_id = v_walkin_id;
  UPDATE public.diagnostic_reports SET patient_id = v_my_profile_id WHERE patient_id = v_walkin_id;
  UPDATE public.medical_records    SET patient_id = v_my_profile_id WHERE patient_id = v_walkin_id;
  UPDATE public.documents          SET patient_id = v_my_profile_id WHERE patient_id = v_walkin_id;

  INSERT INTO public.patient_provider_relationships (
    patient_profile_id, provider_profile_id, provider_type, organization_id, status, granted_by, expires_at, request_note
  )
  SELECT v_my_profile_id, provider_profile_id, provider_type, organization_id, status, v_my_profile_id, expires_at, request_note
  FROM   public.patient_provider_relationships
  WHERE  patient_profile_id = v_walkin_id
  ON CONFLICT (patient_profile_id, provider_profile_id) DO NOTHING;

  DELETE FROM public.patient_provider_relationships WHERE patient_profile_id = v_walkin_id;
  DELETE FROM public.patient_profiles WHERE profile_id = v_walkin_id;
  DELETE FROM public.profiles WHERE id = v_walkin_id;

  INSERT INTO public.audit_logs (actor_user_id, target_patient_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_my_profile_id,
    v_my_profile_id,
    'WALKIN_RECORD_CLAIMED',
    'patient_profiles',
    v_my_profile_id,
    jsonb_build_object('claimed_identifier', v_clean_id)
  );

  RETURN jsonb_build_object('claimed', true, 'patient_identifier', v_clean_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_walkin_patient_record(TEXT, TEXT, DATE) TO authenticated;


-- ───────────────────────────────────────────────────────────
-- 4. CONSENT & SEARCH RPC HARDENING
-- ───────────────────────────────────────────────────────────

-- Remove consent-bypassing RPCs
DROP FUNCTION IF EXISTS public.create_provider_relationship(UUID, UUID);
DROP FUNCTION IF EXISTS public.ensure_clinical_relationship(UUID, UUID);

-- Update walk-in patient creation to establish initial relationship with registering provider
CREATE OR REPLACE FUNCTION public.create_patient_identity(
  p_full_name          TEXT,
  p_gender             TEXT          DEFAULT NULL,
  p_date_of_birth      DATE          DEFAULT NULL,
  p_phone              TEXT          DEFAULT NULL,
  p_email              TEXT          DEFAULT NULL,
  p_blood_group        TEXT          DEFAULT NULL,
  p_emergency_contact  TEXT          DEFAULT NULL
)
RETURNS TABLE (
  profile_id         UUID,
  patient_identifier TEXT,
  is_duplicate       BOOLEAN,
  duplicate_id       UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role            user_role;
  v_provider_id     UUID;
  v_org_id          UUID;
  v_new_profile_id  UUID;
  v_patient_id_text TEXT;
  v_existing_id     UUID;
  v_clean_phone     TEXT;
  v_clean_email     TEXT;
BEGIN
  v_provider_id := public.get_my_profile_id();
  v_role        := public.get_my_role();
  v_org_id      := public.get_my_organization_id();

  IF v_provider_id IS NULL OR v_role NOT IN ('doctor', 'diagnostics', 'hospital') THEN
    RAISE EXCEPTION 'Access denied: Authenticated provider role required.';
  END IF;

  IF p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN
    RAISE EXCEPTION 'Full name is required (minimum 2 characters).';
  END IF;

  v_clean_phone := NULLIF(regexp_replace(trim(COALESCE(p_phone, '')), '[\s\-()]', '', 'g'), '');
  v_clean_email := NULLIF(lower(trim(COALESCE(p_email, ''))), '');

  IF v_clean_phone IS NOT NULL OR v_clean_email IS NOT NULL THEN
    SELECT p.id, pp.patient_identifier
    INTO   v_existing_id, v_patient_id_text
    FROM   public.profiles p
    JOIN   public.patient_profiles pp ON pp.profile_id = p.id
    WHERE  p.role = 'patient'
      AND  (
             (v_clean_phone IS NOT NULL AND regexp_replace(trim(COALESCE(p.phone, '')), '[\s\-()]', '', 'g') = v_clean_phone)
             OR (v_clean_email IS NOT NULL AND lower(p.email) = v_clean_email)
           )
    ORDER BY p.created_at
    LIMIT 1;

    IF v_existing_id IS NOT NULL THEN
      RETURN QUERY SELECT v_existing_id, v_patient_id_text, TRUE, v_existing_id;
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.profiles (
    auth_user_id, role, full_name, email, phone, gender, date_of_birth
  ) VALUES (
    NULL,
    'patient',
    trim(p_full_name),
    v_clean_email,
    v_clean_phone,
    CASE WHEN NULLIF(trim(COALESCE(p_gender, '')), '') IS NOT NULL THEN trim(p_gender)::gender_type ELSE NULL END,
    p_date_of_birth
  )
  RETURNING id INTO v_new_profile_id;

  INSERT INTO public.patient_profiles (
    profile_id, blood_group, emergency_contact, is_registered
  ) VALUES (
    v_new_profile_id,
    NULLIF(trim(COALESCE(p_blood_group, '')), ''),
    NULLIF(trim(COALESCE(p_emergency_contact, '')), ''),
    FALSE
  )
  RETURNING public.patient_profiles.patient_identifier INTO v_patient_id_text;

  -- Walk-in patient is at the registering provider's desk without a portal login yet;
  -- link the registering provider/organization so initial clinical work can proceed.
  INSERT INTO public.patient_provider_relationships (
    patient_profile_id, provider_profile_id, provider_type, organization_id, status, granted_by
  ) VALUES (
    v_new_profile_id, v_provider_id, v_role, v_org_id, 'active', v_provider_id
  )
  ON CONFLICT (patient_profile_id, provider_profile_id) DO NOTHING;

  INSERT INTO public.audit_logs (actor_user_id, target_patient_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_provider_id,
    v_new_profile_id,
    'WALKIN_CREATED',
    'profiles',
    v_new_profile_id,
    jsonb_build_object('patient_identifier', v_patient_id_text)
  );

  RETURN QUERY SELECT v_new_profile_id, v_patient_id_text, FALSE, NULL::UUID;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_patient_identity(TEXT, TEXT, DATE, TEXT, TEXT, TEXT, TEXT) TO authenticated;


-- Fix request_provider_access: verify org ownership and reopen revoked/expired rows cleanly
CREATE OR REPLACE FUNCTION public.request_provider_access(
  p_patient_id UUID,
  p_org_id     UUID DEFAULT NULL,
  p_note       TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_provider_id     UUID;
  v_role            user_role;
  v_my_org_id       UUID;
  v_existing_id     UUID;
  v_existing_status relationship_status;
BEGIN
  v_provider_id := public.get_my_profile_id();
  v_role        := public.get_my_role();
  v_my_org_id   := public.get_my_organization_id();

  IF v_provider_id IS NULL OR v_role NOT IN ('hospital', 'diagnostics', 'doctor') THEN
    RAISE EXCEPTION 'Access denied: Authenticated provider role required.';
  END IF;

  IF v_role IN ('hospital', 'diagnostics') THEN
    IF p_org_id IS NOT NULL AND p_org_id IS DISTINCT FROM v_my_org_id THEN
      RAISE EXCEPTION 'Security violation: Cannot request access on behalf of another organization.';
    END IF;
  ELSE
    v_my_org_id := NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_patient_id AND role = 'patient') THEN
    RAISE EXCEPTION 'Patient not found.';
  END IF;

  SELECT id, status INTO v_existing_id, v_existing_status
  FROM   public.patient_provider_relationships
  WHERE  patient_profile_id = p_patient_id
    AND  (
           provider_profile_id = v_provider_id
           OR (v_my_org_id IS NOT NULL AND organization_id = v_my_org_id)
         )
  ORDER BY
    CASE status
      WHEN 'active'  THEN 1
      WHEN 'pending' THEN 2
      ELSE 3
    END
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    IF v_existing_status = 'active' THEN
      RETURN 'already_active';
    ELSIF v_existing_status = 'pending' THEN
      UPDATE public.patient_provider_relationships
      SET    request_note = COALESCE(p_note, request_note),
             updated_at   = now()
      WHERE  id = v_existing_id;
      RETURN 'already_pending';
    ELSE
      UPDATE public.patient_provider_relationships
      SET    status       = 'pending',
             request_note = p_note,
             updated_at   = now()
      WHERE  id = v_existing_id;

      INSERT INTO public.audit_logs (actor_user_id, target_patient_id, action, entity_type, entity_id)
      VALUES (v_provider_id, p_patient_id, 'ACCESS_RE_REQUESTED', 'patient_provider_relationships', v_existing_id);

      RETURN 'pending';
    END IF;
  END IF;

  INSERT INTO public.patient_provider_relationships (
    patient_profile_id, provider_profile_id, provider_type, organization_id, status, granted_by, request_note
  ) VALUES (
    p_patient_id, v_provider_id, v_role, v_my_org_id, 'pending', v_provider_id, p_note
  )
  RETURNING id INTO v_existing_id;

  INSERT INTO public.audit_logs (actor_user_id, target_patient_id, action, entity_type, entity_id)
  VALUES (v_provider_id, p_patient_id, 'ACCESS_REQUESTED', 'patient_provider_relationships', v_existing_id);

  RETURN 'pending';
END;
$$;

GRANT EXECUTE ON FUNCTION public.request_provider_access(UUID, UUID, TEXT) TO authenticated;


-- Minimal identity lookup by UUID for provider detail & consent request screens (no PII leak)
CREATE OR REPLACE FUNCTION public.get_patient_minimal_identity(p_patient_id UUID)
RETURNS TABLE (
  id                 UUID,
  full_name          TEXT,
  patient_identifier TEXT,
  gender             gender_type,
  is_registered      BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.get_my_role() NOT IN ('doctor', 'diagnostics', 'hospital') THEN
    RAISE EXCEPTION 'Access denied: Provider role required.';
  END IF;

  RETURN QUERY
  SELECT p.id, p.full_name, pp.patient_identifier, p.gender, pp.is_registered
  FROM   public.profiles p
  JOIN   public.patient_profiles pp ON pp.profile_id = p.id
  WHERE  p.id = p_patient_id AND p.role = 'patient';
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_patient_minimal_identity(UUID) TO authenticated;


-- Harden search_patients_for_provider: min length 3, escape wildcards, no pre-consent phone/email leak
DROP FUNCTION IF EXISTS public.search_patients_for_provider(TEXT);
CREATE OR REPLACE FUNCTION public.search_patients_for_provider(p_query TEXT)
RETURNS TABLE (
  id                 UUID,
  full_name          TEXT,
  patient_identifier TEXT,
  gender             gender_type,
  is_registered      BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean   TEXT;
  v_escaped TEXT;
BEGIN
  IF public.get_my_role() NOT IN ('doctor', 'diagnostics', 'hospital') THEN
    RAISE EXCEPTION 'Access denied: Provider role required.';
  END IF;

  v_clean := trim(COALESCE(p_query, ''));
  IF length(v_clean) < 3 THEN
    RAISE EXCEPTION 'Search query must be at least 3 characters.';
  END IF;

  v_escaped := replace(replace(replace(v_clean, '\', '\\'), '%', '\%'), '_', '\_');

  RETURN QUERY
  SELECT p.id, p.full_name, pp.patient_identifier, p.gender, pp.is_registered
  FROM   public.profiles p
  JOIN   public.patient_profiles pp ON pp.profile_id = p.id
  WHERE  p.role = 'patient'
    AND  (
           pp.patient_identifier ILIKE '%' || v_escaped || '%' ESCAPE '\'
           OR p.full_name        ILIKE '%' || v_escaped || '%' ESCAPE '\'
           OR p.phone            ILIKE v_escaped || '%'        ESCAPE '\'
         )
  ORDER BY pp.is_registered DESC, p.full_name
  LIMIT 20;
END;
$$;

GRANT EXECUTE ON FUNCTION public.search_patients_for_provider(TEXT) TO authenticated;


-- Harden lookup_patient_by_identifier: min length 3 + wildcard escaping
CREATE OR REPLACE FUNCTION public.lookup_patient_by_identifier(p_identifier TEXT)
RETURNS TABLE (
  patient_profile_id UUID,
  full_name          TEXT,
  patient_identifier TEXT,
  gender             gender_type
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean   TEXT;
  v_escaped TEXT;
BEGIN
  IF public.get_my_role() NOT IN ('doctor', 'diagnostics', 'hospital') THEN
    RAISE EXCEPTION 'Access denied: Provider role required for patient lookup.';
  END IF;

  v_clean := trim(COALESCE(p_identifier, ''));
  IF length(v_clean) < 3 THEN
    RAISE EXCEPTION 'Identifier must be at least 3 characters.';
  END IF;

  v_escaped := replace(replace(replace(v_clean, '\', '\\'), '%', '\%'), '_', '\_');

  RETURN QUERY
  SELECT p.id AS patient_profile_id, p.full_name, pp.patient_identifier, p.gender
  FROM   public.profiles p
  JOIN   public.patient_profiles pp ON pp.profile_id = p.id
  WHERE  p.role = 'patient'
    AND  (
           pp.patient_identifier = upper(v_clean)
           OR pp.patient_identifier ILIKE '%' || v_escaped || '%' ESCAPE '\'
         )
  ORDER BY (pp.patient_identifier = upper(v_clean)) DESC, p.full_name
  LIMIT 10;
END;
$$;


-- ───────────────────────────────────────────────────────────
-- 5. INPATIENT DISCHARGE RPC & CLINICAL IMMUTABILITY
-- ───────────────────────────────────────────────────────────

-- Drop arbitrary UPDATE/DELETE policies to enforce append-only clinical integrity
DROP POLICY IF EXISTS "prescriptions_update_doctor" ON public.prescriptions;
DROP POLICY IF EXISTS "prescriptions_update_hospital" ON public.prescriptions;
DROP POLICY IF EXISTS "reports_update_diagnostics" ON public.diagnostic_reports;
DROP POLICY IF EXISTS "visits_update_hospital" ON public.hospital_visits;
DROP POLICY IF EXISTS "timeline_update_creator" ON public.medical_records;
DROP POLICY IF EXISTS "documents_delete_uploader" ON public.documents;
DROP POLICY IF EXISTS "audit_logs_insert_own" ON public.audit_logs;

-- Allow patients to read audit entries targeting their own medical record
DROP POLICY IF EXISTS "audit_logs_select_patient" ON public.audit_logs;
CREATE POLICY "audit_logs_select_patient"
  ON public.audit_logs FOR SELECT
  USING (target_patient_id = public.get_my_profile_id());

-- Narrow RPC allowing hospitals to discharge an open admission cleanly
CREATE OR REPLACE FUNCTION public.discharge_hospital_visit(
  p_visit_id          UUID,
  p_discharge_date    DATE,
  p_diagnosis_summary TEXT DEFAULT NULL,
  p_notes             TEXT DEFAULT NULL
)
RETURNS public.hospital_visits
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID;
  v_role     user_role;
  v_org_id   UUID;
  v_visit    public.hospital_visits;
BEGIN
  v_actor_id := public.get_my_profile_id();
  v_role     := public.get_my_role();
  v_org_id   := public.get_my_organization_id();

  IF v_actor_id IS NULL OR v_role != 'hospital' OR v_org_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: Authenticated hospital account required.';
  END IF;

  SELECT * INTO v_visit
  FROM   public.hospital_visits
  WHERE  id = p_visit_id AND hospital_id = v_org_id;

  IF v_visit.id IS NULL THEN
    RAISE EXCEPTION 'Hospital visit not found or not owned by your facility.';
  END IF;

  IF p_discharge_date IS NULL OR p_discharge_date < v_visit.admission_date THEN
    RAISE EXCEPTION 'Discharge date (%) cannot be earlier than admission date (%).', p_discharge_date, v_visit.admission_date;
  END IF;

  UPDATE public.hospital_visits
  SET    discharge_date    = p_discharge_date,
         diagnosis_summary = COALESCE(NULLIF(trim(p_diagnosis_summary), ''), diagnosis_summary),
         notes             = COALESCE(NULLIF(trim(p_notes), ''), notes),
         updated_at        = now()
  WHERE  id = p_visit_id
  RETURNING * INTO v_visit;

  UPDATE public.medical_records
  SET    summary = COALESCE(NULLIF(trim(p_diagnosis_summary), ''), summary)
  WHERE  record_type = 'hospital_visit'
    AND  record_reference_id = p_visit_id;

  INSERT INTO public.audit_logs (actor_user_id, target_patient_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_actor_id,
    v_visit.patient_id,
    'HOSPITAL_VISIT_DISCHARGED',
    'hospital_visits',
    p_visit_id,
    jsonb_build_object('discharge_date', p_discharge_date)
  );

  RETURN v_visit;
END;
$$;

GRANT EXECUTE ON FUNCTION public.discharge_hospital_visit(UUID, DATE, TEXT, TEXT) TO authenticated;


-- ───────────────────────────────────────────────────────────
-- 6. AUTOMATIC CLINICAL & CONSENT AUDIT TRIGGERS
-- ───────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.log_clinical_audit_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor      UUID;
  v_patient_id UUID;
  v_action     TEXT;
BEGIN
  v_actor := COALESCE(public.get_my_profile_id(), NEW.created_by);

  IF TG_TABLE_NAME = 'patient_provider_relationships' THEN
    v_patient_id := NEW.patient_profile_id;
    v_actor      := COALESCE(public.get_my_profile_id(), NEW.granted_by, NEW.provider_profile_id);
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
      v_action := 'CONSENT_' || upper(NEW.status::TEXT);
    ELSE
      RETURN NEW;
    END IF;
  ELSE
    v_patient_id := NEW.patient_id;
    v_action     := upper(TG_TABLE_NAME) || '_' || TG_OP;
  END IF;

  INSERT INTO public.audit_logs (actor_user_id, target_patient_id, action, entity_type, entity_id)
  VALUES (v_actor, v_patient_id, v_action, TG_TABLE_NAME, NEW.id);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_ppr_status ON public.patient_provider_relationships;
CREATE TRIGGER trg_audit_ppr_status
  AFTER UPDATE ON public.patient_provider_relationships
  FOR EACH ROW EXECUTE FUNCTION public.log_clinical_audit_event();

DROP TRIGGER IF EXISTS trg_audit_prescriptions_insert ON public.prescriptions;
CREATE TRIGGER trg_audit_prescriptions_insert
  AFTER INSERT ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.log_clinical_audit_event();

DROP TRIGGER IF EXISTS trg_audit_reports_insert ON public.diagnostic_reports;
CREATE TRIGGER trg_audit_reports_insert
  AFTER INSERT ON public.diagnostic_reports
  FOR EACH ROW EXECUTE FUNCTION public.log_clinical_audit_event();

DROP TRIGGER IF EXISTS trg_audit_visits_insert ON public.hospital_visits;
CREATE TRIGGER trg_audit_visits_insert
  AFTER INSERT ON public.hospital_visits
  FOR EACH ROW EXECUTE FUNCTION public.log_clinical_audit_event();
