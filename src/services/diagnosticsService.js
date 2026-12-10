import { supabase } from '../lib/supabase';
import { normalizePatientProfile } from '../lib/utils';
import { storageService } from './storageService';

export const diagnosticsService = {
  /**
   * Upload/create a new diagnostic report.
   * Requires an active patient-provider relationship (walk-in creation grants
   * initial active relationship; registered patients grant consent via their portal).
   */
  async createReport(reportData) {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) {
      throw new Error('Authentication required. Please sign in.');
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('id')
      .eq('auth_user_id', authData.user.id)
      .single();

    if (profErr || !profile) throw new Error('User profile not found');

    const { data: org } = await supabase
      .from('organizations')
      .select('id, name')
      .eq('profile_id', profile.id)
      .maybeSingle();

    const orgId = org?.id || null;
    if (!orgId) {
      throw new Error('Diagnostic center organization profile not found.');
    }
    const orgName = org?.name || 'Diagnostic Center';

    // Whitelist only columns that exist on diagnostic_reports
    const payload = {
      patient_id: reportData.patient_id,
      diagnostics_organization_id: orgId,
      doctor_id: reportData.doctor_id || null,
      hospital_id: reportData.hospital_id || null,
      test_name: reportData.test_name,
      test_category: reportData.test_category || null,
      report_date: reportData.report_date,
      summary: reportData.summary,
      doctor_notes: reportData.doctor_notes || null,
      test_results: Array.isArray(reportData.test_results) ? reportData.test_results : [],
      document_path: reportData.document_path || null,
      created_by: profile.id,
    };

    const { data, error } = await supabase
      .from('diagnostic_reports')
      .insert([payload])
      .select()
      .single();

    if (error) {
      if (error.code === '42501' || error.message?.toLowerCase().includes('row-level security')) {
        throw new Error(
          'Consent Required: Patient must approve access before this diagnostic center can add reports.'
        );
      }
      throw error;
    }

    if (data.document_path && reportData.file_meta) {
      storageService.createDocumentRecord({
        patientId: data.patient_id,
        uploadedBy: profile.id,
        recordType: 'diagnostic_report',
        recordId: data.id,
        storagePath: data.document_path,
        fileName: reportData.file_meta.name,
        mimeType: reportData.file_meta.type,
        fileSize: reportData.file_meta.size,
      }).catch((docErr) => console.warn('[diagnosticsService] document metadata warning:', docErr));
    }

    const { error: recErr } = await supabase.from('medical_records').insert([{
      patient_id: data.patient_id,
      record_type: 'diagnostic_report',
      record_reference_id: data.id,
      record_date: data.report_date,
      title: data.test_name,
      summary: data.summary,
      provider_name: reportData.doctor_name || '',
      organization_name: orgName,
      created_by: profile.id,
    }]);

    if (recErr) {
      console.warn('[diagnosticsService] timeline index warning:', recErr.message);
    }

    return data;
  },

  /**
   * Get reports created by this diagnostics org.
   */
  async getOrgReports({ page = 1, perPage = 20 } = {}) {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return { reports: [], total: 0 };

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('auth_user_id', authData.user.id)
      .maybeSingle();

    if (!profile) return { reports: [], total: 0 };

    const { data: org } = await supabase
      .from('organizations')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle();

    let query = supabase
      .from('diagnostic_reports')
      .select(`
        *,
        patient:patient_id(id, full_name, email, patient_profiles(patient_identifier)),
        doctor:doctor_id(id, full_name)
      `, { count: 'exact' });

    if (org?.id) {
      query = query.or(`diagnostics_organization_id.eq.${org.id},created_by.eq.${profile.id}`);
    } else {
      query = query.eq('created_by', profile.id);
    }

    const { data, error, count } = await query
      .order('report_date', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);

    if (error) throw error;

    const reports = (data || []).map((r) => ({
      ...r,
      patient_identifier: normalizePatientProfile(r.patient).patient_identifier,
    }));

    return { reports, total: count || 0 };
  },

  /**
   * Get dashboard stats for diagnostics org (includes thisMonth).
   */
  async getDashboardStats() {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return { totalReports: 0, todayReports: 0, thisMonth: 0, pendingRequests: 0 };

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('auth_user_id', authData.user.id)
      .maybeSingle();

    if (!profile) return { totalReports: 0, todayReports: 0, thisMonth: 0, pendingRequests: 0 };

    const { data: org } = await supabase
      .from('organizations')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle();

    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

    let totalQuery = supabase.from('diagnostic_reports').select('id', { count: 'exact', head: true });
    let todayQuery = supabase.from('diagnostic_reports').select('id', { count: 'exact', head: true }).eq('report_date', today);
    let monthQuery = supabase.from('diagnostic_reports').select('id', { count: 'exact', head: true }).gte('report_date', firstOfMonth);
    const pendingQuery = supabase
      .from('patient_provider_relationships')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending')
      .or(org?.id ? `organization_id.eq.${org.id},provider_profile_id.eq.${profile.id}` : `provider_profile_id.eq.${profile.id}`);

    if (org?.id) {
      const filterStr = `diagnostics_organization_id.eq.${org.id},created_by.eq.${profile.id}`;
      totalQuery = totalQuery.or(filterStr);
      todayQuery = todayQuery.or(filterStr);
      monthQuery = monthQuery.or(filterStr);
    } else {
      totalQuery = totalQuery.eq('created_by', profile.id);
      todayQuery = todayQuery.eq('created_by', profile.id);
      monthQuery = monthQuery.eq('created_by', profile.id);
    }

    const [total, todayRes, monthRes, pendingRes] = await Promise.all([
      totalQuery,
      todayQuery,
      monthQuery,
      pendingQuery,
    ]);

    return {
      totalReports: total.count || 0,
      todayReports: todayRes.count || 0,
      thisMonth: monthRes.count || 0,
      pendingRequests: pendingRes.count || 0,
    };
  },
};
