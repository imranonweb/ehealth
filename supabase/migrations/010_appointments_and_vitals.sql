-- ============================================================================
-- Migration 010: Online Appointments, Telemedicine & Patient Health Vitals
-- ============================================================================

-- 1. Appointments & Telemedicine Sessions
CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  doctor_name text NOT NULL,
  specialty text NOT NULL,
  appointment_date date NOT NULL,
  time_slot text NOT NULL,
  visit_type text NOT NULL CHECK (visit_type IN ('in_person', 'telemedicine')),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  meeting_url text,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient_date
  ON public.appointments (patient_id, appointment_date DESC);

CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date
  ON public.appointments (doctor_id, appointment_date DESC);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients can view own appointments" ON public.appointments;
CREATE POLICY "Patients can view own appointments"
  ON public.appointments FOR SELECT
  USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Patients can book own appointments" ON public.appointments;
CREATE POLICY "Patients can book own appointments"
  ON public.appointments FOR INSERT
  WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Patients can update own appointments" ON public.appointments;
CREATE POLICY "Patients can update own appointments"
  ON public.appointments FOR UPDATE
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Doctors can view assigned appointments" ON public.appointments;
CREATE POLICY "Doctors can view assigned appointments"
  ON public.appointments FOR SELECT
  USING (auth.uid() = doctor_id);

DROP POLICY IF EXISTS "Doctors can update assigned appointments" ON public.appointments;
CREATE POLICY "Doctors can update assigned appointments"
  ON public.appointments FOR UPDATE
  USING (auth.uid() = doctor_id)
  WITH CHECK (auth.uid() = doctor_id);


-- 2. Patient Vitals & Health Tracking
CREATE TABLE IF NOT EXISTS public.patient_vitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  systolic integer CHECK (systolic BETWEEN 60 AND 260),
  diastolic integer CHECK (diastolic BETWEEN 40 AND 160),
  heart_rate integer CHECK (heart_rate BETWEEN 30 AND 220),
  blood_glucose numeric(5, 1) CHECK (blood_glucose BETWEEN 2.0 AND 35.0),
  weight_kg numeric(5, 1) CHECK (weight_kg BETWEEN 2.0 AND 300.0),
  notes text,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_patient_vitals_patient_recorded
  ON public.patient_vitals (patient_id, recorded_at DESC);

ALTER TABLE public.patient_vitals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients can manage own vitals" ON public.patient_vitals;
CREATE POLICY "Patients can manage own vitals"
  ON public.patient_vitals FOR ALL
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Authorized providers can view patient vitals" ON public.patient_vitals;
CREATE POLICY "Authorized providers can view patient vitals"
  ON public.patient_vitals FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.patient_provider_relationships ppr
      WHERE ppr.patient_profile_id = patient_vitals.patient_id
        AND ppr.provider_profile_id = auth.uid()
        AND ppr.status = 'active'
    )
  );
