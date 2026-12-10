import { supabase, isSupabaseConfigured } from '../lib/supabase';

const memoryVitals = new Map();

function storageKey(patientId) {
  return `ehealth_vitals_${patientId || 'guest'}`;
}

function getDefaultSeedVitals(patientId) {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  return [
    {
      id: 'seed-vital-1',
      patient_id: patientId || 'guest',
      systolic: 118,
      diastolic: 78,
      heart_rate: 72,
      blood_glucose: 5.4,
      weight_kg: 68.5,
      notes: 'Morning baseline check',
      recorded_at: new Date(now - 1 * day).toISOString(),
    },
    {
      id: 'seed-vital-2',
      patient_id: patientId || 'guest',
      systolic: 122,
      diastolic: 80,
      heart_rate: 75,
      blood_glucose: 5.7,
      weight_kg: 68.8,
      notes: 'Post-walk check',
      recorded_at: new Date(now - 4 * day).toISOString(),
    },
    {
      id: 'seed-vital-3',
      patient_id: patientId || 'guest',
      systolic: 124,
      diastolic: 82,
      heart_rate: 74,
      blood_glucose: 5.9,
      weight_kg: 69.0,
      notes: 'Routine evening check',
      recorded_at: new Date(now - 8 * day).toISOString(),
    },
    {
      id: 'seed-vital-4',
      patient_id: patientId || 'guest',
      systolic: 120,
      diastolic: 79,
      heart_rate: 71,
      blood_glucose: 5.5,
      weight_kg: 69.2,
      notes: 'Weekly wellness check',
      recorded_at: new Date(now - 12 * day).toISOString(),
    },
  ];
}

function readLocalVitals(patientId) {
  const key = storageKey(patientId);
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
      const seed = getDefaultSeedVitals(patientId);
      localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }
  } catch {
    // Fallback to memory store
  }
  if (!memoryVitals.has(key)) {
    memoryVitals.set(key, getDefaultSeedVitals(patientId));
  }
  return memoryVitals.get(key);
}

function writeLocalVitals(patientId, list) {
  const key = storageKey(patientId);
  memoryVitals.set(key, list);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(list));
    }
  } catch {
    // Ignore storage errors
  }
}

export const vitalsService = {
  async getPatientVitals(patientId) {
    if (isSupabaseConfigured && patientId) {
      try {
        const { data, error } = await supabase
          .from('patient_vitals')
          .select('*')
          .eq('patient_id', patientId)
          .order('recorded_at', { ascending: false })
          .limit(12);

        if (!error && Array.isArray(data) && data.length > 0) {
          return data;
        }
      } catch {
        // Fallback cleanly to local vitals
      }
    }

    return readLocalVitals(patientId);
  },

  async logVital(patientId, entry) {
    const cleanEntry = {
      id: `vital-${Date.now()}`,
      patient_id: patientId || 'guest',
      systolic: entry.systolic ? Number(entry.systolic) : null,
      diastolic: entry.diastolic ? Number(entry.diastolic) : null,
      heart_rate: entry.heart_rate ? Number(entry.heart_rate) : null,
      blood_glucose: entry.blood_glucose ? Number(entry.blood_glucose) : null,
      weight_kg: entry.weight_kg ? Number(entry.weight_kg) : null,
      notes: entry.notes?.trim() || null,
      recorded_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && patientId && patientId !== 'guest') {
      try {
        const { data, error } = await supabase
          .from('patient_vitals')
          .insert({
            patient_id: patientId,
            systolic: cleanEntry.systolic,
            diastolic: cleanEntry.diastolic,
            heart_rate: cleanEntry.heart_rate,
            blood_glucose: cleanEntry.blood_glucose,
            weight_kg: cleanEntry.weight_kg,
            notes: cleanEntry.notes,
          })
          .select()
          .single();

        if (!error && data) {
          return data;
        }
      } catch {
        // Fall back to localStorage when table isn't provisioned yet
      }
    }

    const existing = readLocalVitals(patientId);
    const updated = [cleanEntry, ...existing].slice(0, 12);
    writeLocalVitals(patientId, updated);
    return cleanEntry;
  },
};
