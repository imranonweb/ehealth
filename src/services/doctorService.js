import { supabase } from '../lib/supabase';
import { normalizePatientProfile } from '../lib/utils';
import { searchService } from './searchService';

export const doctorService = {
  /**
   * Fetches counts and recent patient activity for Doctor Dashboard.
   */
  async getDashboardData(doctorProfileId) {
    let docId = doctorProfileId;
    if (!docId) {
      const { data: authUser } = await supabase.auth.getUser();
      if (authUser?.user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('id')
          .eq('auth_user_id', authUser.user.id)
          .maybeSingle();
        if (prof) docId = prof.id;
      }
    }

    if (!docId) {
      return {
        patientCount: 0,
        prescriptionCount: 0,
        reportCount: 0,
        visitCount: 0,
        recentActivity: [],
      };
    }

    try {
      const [relCountRes, prCountRes, repCountRes, visCountRes, recRes] = await Promise.all([
        supabase
          .from('patient_provider_relationships')
          .select('id', { count: 'exact', head: true })
          .eq('provider_profile_id', docId)
          .eq('status', 'active'),
        supabase
          .from('prescriptions')
          .select('id', { count: 'exact', head: true })
          .or(`doctor_id.eq.${docId},created_by.eq.${docId}`),
        supabase
          .from('diagnostic_reports')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('hospital_visits')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('medical_records')
          .select(`
            id,
            patient_id,
            record_type,
            record_reference_id,
            title,
            summary,
            provider_name,
            organization_name,
            record_date,
            created_at,
            patient:patient_id (
              id,
              full_name,
              email,
              patient_profiles (patient_identifier)
            )
          `)
          .order('record_date', { ascending: false })
          .limit(6),
      ]);

      const recentActivity = (recRes.data || []).map((rec) => ({
        ...rec,
        patient_identifier: normalizePatientProfile(rec.patient).patient_identifier,
      }));

      return {
        patientCount: relCountRes.count ?? 0,
        prescriptionCount: prCountRes.count ?? 0,
        reportCount: repCountRes.count ?? 0,
        visitCount: visCountRes.count ?? 0,
        recentActivity,
      };
    } catch (err) {
      console.error('doctorService.getDashboardData error:', err);
      return {
        patientCount: 0,
        prescriptionCount: 0,
        reportCount: 0,
        visitCount: 0,
        recentActivity: [],
      };
    }
  },

  /**
   * Fetches authorized patients for the authenticated doctor.
   */
  async getAuthorizedPatients(doctorProfileId) {
    let docId = doctorProfileId;
    if (!docId) {
      const { data: authUser } = await supabase.auth.getUser();
      if (authUser?.user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('id')
          .eq('auth_user_id', authUser.user.id)
          .maybeSingle();
        if (prof) docId = prof.id;
      }
    }
    if (!docId) return [];

    try {
      const patientMap = new Map();
      const patientIds = [];

      const { data: relationships, error: relError } = await supabase
        .from('patient_provider_relationships')
        .select(`
          id,
          status,
          created_at,
          patient_profile_id,
          patient:patient_profile_id (
            id,
            full_name,
            email,
            phone,
            gender,
            date_of_birth,
            blood_group,
            patient_profiles (
              patient_identifier,
              blood_group,
              allergies,
              emergency_contact,
              is_registered
            )
          )
        `)
        .eq('provider_profile_id', docId)
        .eq('status', 'active');

      if (!relError && Array.isArray(relationships)) {
        relationships.forEach((rel) => {
          const p = rel.patient;
          const patientId = p?.id || rel.patient_profile_id;
          if (patientId && !patientMap.has(patientId)) {
            const pp = normalizePatientProfile(p);
            patientIds.push(patientId);
            patientMap.set(patientId, {
              id: patientId,
              full_name: p?.full_name || 'Patient',
              email: p?.email || '',
              phone: p?.phone || '',
              gender: p?.gender || '',
              date_of_birth: p?.date_of_birth || null,
              patient_identifier: pp.patient_identifier,
              blood_group: pp.blood_group,
              allergies: pp.allergies,
              emergency_contact: pp.emergency_contact,
              is_registered: pp.is_registered,
              relationship_status: rel.status || 'active',
              relationship_since: rel.created_at,
              record_count: 0,
              last_record: null,
              records: [],
            });
          }
        });
      }

      try {
        const { data: prescData } = await supabase
          .from('prescriptions')
          .select(`
            id,
            patient_id,
            prescription_date,
            diagnosis,
            patient:patient_id (
              id,
              full_name,
              email,
              phone,
              gender,
              date_of_birth,
              blood_group,
              patient_profiles (
                patient_identifier,
                blood_group,
                allergies,
                emergency_contact,
                is_registered
              )
            )
          `)
          .eq('doctor_id', docId)
          .order('prescription_date', { ascending: false });

        if (Array.isArray(prescData)) {
          prescData.forEach((pr) => {
            const p = pr.patient;
            const pid = pr.patient_id;
            if (pid && !patientMap.has(pid)) {
              const pp = normalizePatientProfile(p);
              patientIds.push(pid);
              patientMap.set(pid, {
                id: pid,
                full_name: p?.full_name || 'Patient',
                email: p?.email || '',
                phone: p?.phone || '',
                gender: p?.gender || '',
                date_of_birth: p?.date_of_birth || null,
                patient_identifier: pp.patient_identifier,
                blood_group: pp.blood_group,
                allergies: pp.allergies,
                emergency_contact: pp.emergency_contact,
                is_registered: pp.is_registered,
                relationship_status: 'active',
                relationship_since: pr.prescription_date,
                record_count: 0,
                last_record: {
                  date: pr.prescription_date,
                  type: 'prescription',
                  title: `Prescription — ${pr.diagnosis || 'General'}`,
                },
                records: [],
              });
            }
          });
        }
      } catch {
        // Continue if secondary lookup fails
      }

      if (patientIds.length > 0) {
        try {
          const { data: records } = await supabase
            .from('medical_records')
            .select('id, patient_id, record_type, title, record_date')
            .in('patient_id', patientIds)
            .order('record_date', { ascending: false });

          if (Array.isArray(records)) {
            records.forEach((rec) => {
              const patientData = patientMap.get(rec.patient_id);
              if (patientData) {
                patientData.record_count += 1;
                patientData.records.push(rec);
                if (!patientData.last_record) {
                  patientData.last_record = {
                    date: rec.record_date,
                    type: rec.record_type,
                    title: rec.title,
                  };
                }
              }
            });
          }
        } catch {
          // Continue
        }
      }

      return Array.from(patientMap.values());
    } catch (err) {
      console.error('doctorService.getAuthorizedPatients error:', err);
      return [];
    }
  },

  /**
   * Fetches detailed clinical data for a patient.
   */
  async getPatientDetail(patientId) {
    if (!patientId) return null;

    try {
      const patient = await searchService.getPatientById(patientId);
      if (!patient) return null;

      const [recRes, prescRes, repRes, visRes] = await Promise.all([
        supabase
          .from('medical_records')
          .select('*')
          .eq('patient_id', patientId)
          .order('record_date', { ascending: false }),
        supabase
          .from('prescriptions')
          .select('*, doctor:doctor_id(id, full_name), hospital:hospital_id(id, name)')
          .eq('patient_id', patientId)
          .order('prescription_date', { ascending: false }),
        supabase
          .from('diagnostic_reports')
          .select('*, diagnostics_org:diagnostics_organization_id(id, name)')
          .eq('patient_id', patientId)
          .order('report_date', { ascending: false }),
        supabase
          .from('hospital_visits')
          .select('*, hospital:hospital_id(id, name), doctor:doctor_id(id, full_name)')
          .eq('patient_id', patientId)
          .order('admission_date', { ascending: false }),
      ]);

      return {
        patient,
        timeline: recRes.data || [],
        prescriptions: prescRes.data || [],
        reports: repRes.data || [],
        visits: visRes.data || [],
      };
    } catch (err) {
      console.error('doctorService.getPatientDetail error:', err);
      throw err;
    }
  },
};
