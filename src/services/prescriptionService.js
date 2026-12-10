import { supabase } from '../lib/supabase';
import { normalizePatientProfile } from '../lib/utils';
import { storageService } from './storageService';

export const prescriptionService = {
  /**
   * Create a new prescription.
   * Requires an active patient-provider relationship.
   */
  async createPrescription(prescriptionData) {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) {
      throw new Error('Authentication required. Please sign in to issue prescriptions.');
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('auth_user_id', authData.user.id)
      .single();

    if (profErr || !profile) {
      throw new Error('User profile not found. Please reload the page.');
    }

    const doctorId = prescriptionData.doctor_id || (profile.role === 'doctor' ? profile.id : null);
    const hospitalId = prescriptionData.hospital_id || null;

    if (!doctorId && !hospitalId) {
      throw new Error('A prescription must be linked to an issuing doctor or hospital.');
    }

    const payload = {
      patient_id: prescriptionData.patient_id,
      doctor_id: doctorId,
      hospital_id: hospitalId,
      visit_id: prescriptionData.visit_id || null,
      prescription_date: prescriptionData.prescription_date,
      diagnosis: prescriptionData.diagnosis,
      clinical_notes: prescriptionData.clinical_notes || null,
      instructions: prescriptionData.instructions || null,
      medications: prescriptionData.medications || [],
      document_path: prescriptionData.document_path || null,
      created_by: profile.id,
    };

    const { data, error } = await supabase
      .from('prescriptions')
      .insert([payload])
      .select()
      .single();

    if (error) {
      if (error.code === '42501' || error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('policy')) {
        throw new Error(
          'Consent Required: Patient must approve access before issuing a prescription.'
        );
      }
      throw error;
    }

    if (data.document_path && prescriptionData.file_meta) {
      storageService.createDocumentRecord({
        patientId: data.patient_id,
        uploadedBy: profile.id,
        recordType: 'prescription',
        recordId: data.id,
        storagePath: data.document_path,
        fileName: prescriptionData.file_meta.name,
        mimeType: prescriptionData.file_meta.type,
        fileSize: prescriptionData.file_meta.size,
      }).catch((docErr) => console.warn('[prescriptionService] document metadata warning:', docErr));
    }

    const { error: recErr } = await supabase.from('medical_records').insert([{
      patient_id: data.patient_id,
      record_type: 'prescription',
      record_reference_id: data.id,
      record_date: data.prescription_date,
      title: `Prescription — ${data.diagnosis || 'General'}`,
      summary: data.clinical_notes || data.instructions || '',
      provider_name: prescriptionData.attending_doctor_name || profile.full_name || '',
      organization_name: prescriptionData.hospital_name || '',
      created_by: profile.id,
    }]);

    if (recErr) {
      console.warn('Could not index prescription to timeline:', recErr.message);
    }

    return data;
  },

  /**
   * Get prescriptions created by the current doctor.
   */
  async getMyPrescriptions({ page = 1, perPage = 20 } = {}) {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return { prescriptions: [], total: 0 };

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('auth_user_id', authData.user.id)
      .maybeSingle();

    if (!profile) return { prescriptions: [], total: 0 };

    const { data, error, count } = await supabase
      .from('prescriptions')
      .select(`
        *,
        patient:patient_id(id, full_name, email, patient_profiles(patient_identifier)),
        hospital:hospital_id(id, name)
      `, { count: 'exact' })
      .or(`doctor_id.eq.${profile.id},created_by.eq.${profile.id}`)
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
   * Get prescriptions for a specific patient.
   */
  async getPatientPrescriptions(patientId, { page = 1, perPage = 20 } = {}) {
    const { data, error, count } = await supabase
      .from('prescriptions')
      .select(`
        *,
        doctor:doctor_id(id, full_name),
        hospital:hospital_id(id, name)
      `, { count: 'exact' })
      .eq('patient_id', patientId)
      .order('prescription_date', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);

    if (error) throw error;
    return { prescriptions: data || [], total: count || 0 };
  },

  /**
   * Get a single prescription by ID.
   */
  async getPrescriptionById(id) {
    const { data, error } = await supabase
      .from('prescriptions')
      .select(`
        *,
        doctor:doctor_id(id, full_name, email),
        hospital:hospital_id(id, name),
        patient:patient_id(id, full_name, email, date_of_birth, gender)
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },
};
