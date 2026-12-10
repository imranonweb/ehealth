import { supabase } from '../lib/supabase';
import { normalizePatientProfile } from '../lib/utils';

async function resolveHospitalContext() {
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();

  if (!profile) return null;

  const { data: org } = await supabase
    .from('organizations')
    .select('id, name')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!org) return null;
  return { profileId: profile.id, org };
}

export const hospitalService = {
  /**
   * Create a hospital visit / admission record.
   */
  async createVisit(visitData) {
    const ctx = await resolveHospitalContext();
    if (!ctx) throw new Error('Authenticated hospital organization not found');

    const payload = {
      patient_id: visitData.patient_id,
      hospital_id: ctx.org.id,
      doctor_id: visitData.doctor_id || null,
      visit_type: visitData.visit_type || 'outpatient',
      department: visitData.department || null,
      admission_date: visitData.admission_date,
      discharge_date: visitData.discharge_date || null,
      reason: visitData.reason,
      diagnosis_summary: visitData.diagnosis_summary || null,
      notes: visitData.notes || null,
      created_by: ctx.profileId,
    };

    const { data, error } = await supabase
      .from('hospital_visits')
      .insert([payload])
      .select()
      .single();

    if (error) {
      if (error.code === '42501' || error.message?.toLowerCase().includes('row-level security')) {
        throw new Error(
          'Consent Required: Patient must approve access before this hospital can add visit records.'
        );
      }
      throw error;
    }

    const { error: recErr } = await supabase.from('medical_records').insert([{
      patient_id: data.patient_id,
      record_type: 'hospital_visit',
      record_reference_id: data.id,
      record_date: data.admission_date,
      title: `Hospital Visit — ${data.department || 'General'}`,
      summary: data.diagnosis_summary || data.reason,
      provider_name: visitData.doctor_name || '',
      organization_name: ctx.org.name,
      created_by: ctx.profileId,
    }]);

    if (recErr) {
      console.warn('[hospitalService] timeline index warning:', recErr.message);
    }

    return data;
  },

  /**
   * Discharge / complete an open hospital encounter via RPC.
   */
  async dischargeVisit(visitId, { dischargeDate, diagnosisSummary, notes }) {
    const { data, error } = await supabase.rpc('discharge_hospital_visit', {
      p_visit_id: visitId,
      p_discharge_date: dischargeDate,
      p_diagnosis_summary: diagnosisSummary || null,
      p_notes: notes || null,
    });

    if (error) throw error;
    return data;
  },

  /**
   * Get hospital visits for this hospital.
   */
  async getVisits({ page = 1, perPage = 20 } = {}) {
    const ctx = await resolveHospitalContext();
    if (!ctx) return { visits: [], total: 0 };

    const { data, error, count } = await supabase
      .from('hospital_visits')
      .select(`
        *,
        patient:patient_id(id, full_name, email, patient_profiles(patient_identifier)),
        doctor:doctor_id(id, full_name)
      `, { count: 'exact' })
      .eq('hospital_id', ctx.org.id)
      .order('admission_date', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);

    if (error) throw error;

    const visits = (data || []).map((v) => ({
      ...v,
      patient_identifier: normalizePatientProfile(v.patient).patient_identifier,
    }));

    return { visits, total: count || 0 };
  },

  /**
   * Get hospital prescriptions.
   */
  async getPrescriptions({ page = 1, perPage = 20 } = {}) {
    const ctx = await resolveHospitalContext();
    if (!ctx) return { prescriptions: [], total: 0 };

    const { data, error, count } = await supabase
      .from('prescriptions')
      .select(`
        *,
        patient:patient_id(id, full_name, email, patient_profiles(patient_identifier)),
        doctor:doctor_id(id, full_name)
      `, { count: 'exact' })
      .eq('hospital_id', ctx.org.id)
      .order('prescription_date', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);

    if (error) throw error;

    const prescriptions = (data || []).map((p) => ({
      ...p,
      patient_identifier: normalizePatientProfile(p.patient).patient_identifier,
    }));

    return { prescriptions, total: count || 0 };
  },

  /**
   * Get dashboard stats for the hospital.
   */
  async getDashboardStats() {
    const ctx = await resolveHospitalContext();
    if (!ctx) return { totalVisits: 0, totalPrescriptions: 0, thisMonth: 0 };

    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [visits, prescriptions, monthlyVisits] = await Promise.all([
      supabase.from('hospital_visits').select('id', { count: 'exact', head: true }).eq('hospital_id', ctx.org.id),
      supabase.from('prescriptions').select('id', { count: 'exact', head: true }).eq('hospital_id', ctx.org.id),
      supabase.from('hospital_visits').select('id', { count: 'exact', head: true }).eq('hospital_id', ctx.org.id).gte('created_at', firstOfMonth),
    ]);

    return {
      totalVisits: visits.count || 0,
      totalPrescriptions: prescriptions.count || 0,
      thisMonth: monthlyVisits.count || 0,
    };
  },
};
