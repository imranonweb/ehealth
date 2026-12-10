import { supabase } from '../lib/supabase';
import { normalizePatientProfile } from '../lib/utils';

export const searchService = {
  /**
   * Comprehensive patient search for healthcare provider roles.
   * Uses SECURITY DEFINER RPCs to discover patients without pre-existing
   * relationship PII leakage.
   */
  async searchPatients(query, { limit = 20 } = {}) {
    if (!query || !query.trim()) return [];

    const raw = query.trim();
    if (raw.length < 3) return [];

    try {
      const patientMap = new Map();

      try {
        const { data: rpcData, error: rpcErr } = await supabase.rpc(
          'search_patients_for_provider',
          { p_query: raw }
        );

        if (rpcErr) {
          console.warn('[searchService] search_patients_for_provider error:', rpcErr.message);
        } else if (Array.isArray(rpcData)) {
          rpcData.forEach((p) => {
            if (p?.id && !patientMap.has(p.id)) {
              patientMap.set(p.id, {
                id: p.id,
                full_name: p.full_name,
                patient_identifier: p.patient_identifier,
                gender: p.gender,
                is_registered: Boolean(p.is_registered),
                phone: p.phone || null,
                email: p.email || null,
                date_of_birth: null,
              });
            }
          });
        }
      } catch (rpcEx) {
        console.warn('[searchService] search_patients_for_provider exception:', rpcEx);
      }

      if (patientMap.size < limit) {
        try {
          const { data: idData, error: idErr } = await supabase.rpc(
            'lookup_patient_by_identifier',
            { p_identifier: raw.toUpperCase() }
          );

          if (!idErr && Array.isArray(idData)) {
            idData.forEach((p) => {
              const pid = p.patient_profile_id || p.id;
              if (pid && !patientMap.has(pid)) {
                patientMap.set(pid, {
                  id: pid,
                  full_name: p.full_name,
                  patient_identifier: p.patient_identifier,
                  gender: p.gender,
                  is_registered: true,
                  phone: null,
                  email: null,
                  date_of_birth: null,
                });
              }
            });
          }
        } catch (idEx) {
          console.warn('[searchService] lookup_patient_by_identifier exception:', idEx);
        }
      }

      return Array.from(patientMap.values()).slice(0, limit);
    } catch (err) {
      console.error('[searchService] searchPatients fatal error:', err);
      return [];
    }
  },

  /**
   * Search by exact or partial patient identifier string.
   */
  async searchByPatientId(patientId) {
    if (!patientId || patientId.trim().length < 3) return null;

    try {
      const { data, error } = await supabase.rpc('lookup_patient_by_identifier', {
        p_identifier: patientId.trim().toUpperCase(),
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        const p = data[0];
        return {
          id: p.patient_profile_id || p.id,
          full_name: p.full_name,
          patient_identifier: p.patient_identifier,
          gender: p.gender,
          phone: null,
          email: null,
          date_of_birth: null,
        };
      }
    } catch (e) {
      console.warn('[searchService] searchByPatientId RPC error:', e);
    }

    const matches = await this.searchPatients(patientId, { limit: 1 });
    return matches.length > 0 ? matches[0] : null;
  },

  /**
   * Get patient profile by UUID.
   * Tries full authorized profile first; falls back to minimal identity RPC
   * so pre-consent detail pages can display the Consent Request gate.
   */
  async getPatientById(id) {
    if (!id) return null;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id, full_name, email, phone, gender, date_of_birth, blood_group,
          patient_profiles (
            patient_identifier,
            blood_group,
            allergies,
            emergency_contact,
            is_registered
          )
        `)
        .eq('id', id)
        .eq('role', 'patient')
        .maybeSingle();

      if (!error && data) {
        const pp = normalizePatientProfile(data);
        return {
          id: data.id,
          full_name: data.full_name,
          email: data.email,
          phone: data.phone,
          gender: data.gender,
          date_of_birth: data.date_of_birth,
          patient_profiles: data.patient_profiles,
          ...pp,
        };
      }

      // Pre-consent or walk-in fallback via SECURITY DEFINER RPC
      const { data: rpcRows, error: rpcErr } = await supabase.rpc(
        'get_patient_minimal_identity',
        { p_patient_id: id }
      );

      if (!rpcErr && Array.isArray(rpcRows) && rpcRows.length > 0) {
        const row = rpcRows[0];
        return {
          id: row.id,
          full_name: row.full_name,
          patient_identifier: row.patient_identifier,
          gender: row.gender,
          is_registered: Boolean(row.is_registered),
          email: null,
          phone: null,
          date_of_birth: null,
          blood_group: null,
          allergies: null,
          emergency_contact: null,
        };
      }

      return null;
    } catch (err) {
      console.error('[searchService] getPatientById error:', err);
      return null;
    }
  },
};
