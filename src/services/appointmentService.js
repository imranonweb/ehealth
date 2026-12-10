import { supabase, isSupabaseConfigured } from '../lib/supabase';

const memoryAppointments = new Map();

function storageKey(patientId) {
  return `ehealth_appointments_${patientId || 'guest'}`;
}

function readLocalAppointments(patientId) {
  const key = storageKey(patientId);
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    }
  } catch {
    // Fallback to memory map
  }
  return memoryAppointments.get(key) || [];
}

function writeLocalAppointments(patientId, list) {
  const key = storageKey(patientId);
  memoryAppointments.set(key, list);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(list));
    }
  } catch {
    // Ignore storage quota / restricted environment errors
  }
}

export const CURATED_DOCTORS = [
  {
    id: 'curated-doc-1',
    doctorProfileId: null,
    name: 'Dr. Farhana Rahman',
    specialty: 'Cardiology',
    qualification: 'MBBS, MD (Cardiology), FCPS',
    facility: 'Dhaka Medical Hub',
    experienceYears: 14,
    rating: 4.9,
    reviewCount: 184,
    feeBdt: 1200,
    telemedicineSupported: true,
    inPersonSupported: true,
    nextAvailable: 'Today, 04:30 PM',
    languages: ['English', 'বাংলা'],
    initials: 'FR',
    tone: 'teal',
  },
  {
    id: 'curated-doc-2',
    doctorProfileId: null,
    name: 'Dr. Mahmudul Hasan',
    specialty: 'Internal Medicine',
    qualification: 'MBBS, FCPS (Medicine)',
    facility: 'Green Life Care',
    experienceYears: 11,
    rating: 4.8,
    reviewCount: 142,
    feeBdt: 1000,
    telemedicineSupported: true,
    inPersonSupported: true,
    nextAvailable: 'Today, 07:00 PM',
    languages: ['English', 'বাংলা'],
    initials: 'MH',
    tone: 'green',
  },
  {
    id: 'curated-doc-3',
    doctorProfileId: null,
    name: 'Dr. Nusrat Jahan',
    specialty: 'Pediatrics',
    qualification: 'MBBS, DCH, FCPS (Pediatrics)',
    facility: 'Meridian Diagnostic Centre',
    experienceYears: 9,
    rating: 4.9,
    reviewCount: 210,
    feeBdt: 900,
    telemedicineSupported: true,
    inPersonSupported: true,
    nextAvailable: 'Tomorrow, 11:00 AM',
    languages: ['English', 'বাংলা'],
    initials: 'NJ',
    tone: 'sky',
  },
  {
    id: 'curated-doc-4',
    doctorProfileId: null,
    name: 'Dr. Tasnim Chowdhury',
    specialty: 'Gynecology',
    qualification: 'MBBS, MS (Obs & Gynae)',
    facility: 'Green Life Care',
    experienceYears: 12,
    rating: 4.8,
    reviewCount: 163,
    feeBdt: 1100,
    telemedicineSupported: true,
    inPersonSupported: true,
    nextAvailable: 'Tomorrow, 02:30 PM',
    languages: ['English', 'বাংলা'],
    initials: 'TC',
    tone: 'teal',
  },
  {
    id: 'curated-doc-5',
    doctorProfileId: null,
    name: 'Dr. Rafiqul Islam',
    specialty: 'Dermatology',
    qualification: 'MBBS, DDV, MCPS (Dermatology)',
    facility: 'Dhaka Medical Hub',
    experienceYears: 8,
    rating: 4.7,
    reviewCount: 98,
    feeBdt: 850,
    telemedicineSupported: true,
    inPersonSupported: false,
    nextAvailable: 'Today, 05:15 PM',
    languages: ['English', 'বাংলা'],
    initials: 'RI',
    tone: 'green',
  },
  {
    id: 'curated-doc-6',
    doctorProfileId: null,
    name: 'Dr. Kamrul Ahsan',
    specialty: 'Neurology',
    qualification: 'MBBS, MD (Neurology)',
    facility: 'Meridian Diagnostic Centre',
    experienceYears: 15,
    rating: 4.9,
    reviewCount: 176,
    feeBdt: 1400,
    telemedicineSupported: false,
    inPersonSupported: true,
    nextAvailable: 'Thu, 10:00 AM',
    languages: ['English', 'বাংলা'],
    initials: 'KA',
    tone: 'sky',
  },
];

export const DOCTOR_SPECIALTIES = [
  'All',
  'Cardiology',
  'Internal Medicine',
  'Pediatrics',
  'Gynecology',
  'Dermatology',
  'Neurology',
];

function buildMeetingUrl(doctorName, appointmentDate, timeSlot) {
  const slug = `${doctorName}-${appointmentDate}-${timeSlot}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `https://meet.jit.si/ehealth-consult-${slug}`;
}

function makeUuidFallback() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `appt-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export const appointmentService = {
  async listDoctors({ query = '', specialty = 'All', mode = 'all' } = {}) {
    let pool = [...CURATED_DOCTORS];

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select(`
            id,
            full_name,
            doctor_profiles (
              specialization,
              qualification,
              chamber_address
            )
          `)
          .eq('role', 'doctor')
          .limit(20);

        if (!error && Array.isArray(data) && data.length > 0) {
          const existingNames = new Set(pool.map((d) => d.name.toLowerCase()));
          const remoteDoctors = data
            .filter((row) => row.full_name && !existingNames.has(row.full_name.toLowerCase()))
            .map((row) => {
              const dp = Array.isArray(row.doctor_profiles)
                ? row.doctor_profiles[0]
                : row.doctor_profiles;
              const name = row.full_name.startsWith('Dr.') ? row.full_name : `Dr. ${row.full_name}`;
              const initials = name
                .replace(/^Dr\.\s*/i, '')
                .split(' ')
                .filter(Boolean)
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return {
                id: row.id,
                doctorProfileId: row.id,
                name,
                specialty: dp?.specialization || 'Internal Medicine',
                qualification: dp?.qualification || 'MBBS, Registered Physician',
                facility: dp?.chamber_address || 'Dhaka Medical Hub',
                experienceYears: 8,
                rating: 4.8,
                reviewCount: 45,
                feeBdt: 1000,
                telemedicineSupported: true,
                inPersonSupported: true,
                nextAvailable: 'Today, 04:30 PM',
                languages: ['English', 'বাংলা'],
                initials: initials || 'DR',
                tone: 'teal',
              };
            });
          pool = [...remoteDoctors, ...pool];
        }
      } catch {
        // Silently keep curated specialists when directory query is unavailable
      }
    }

    const q = query.trim().toLowerCase();
    return pool.filter((doc) => {
      if (specialty && specialty !== 'All' && doc.specialty !== specialty) {
        return false;
      }
      if (mode === 'telemedicine' && !doc.telemedicineSupported) {
        return false;
      }
      if (mode === 'in_person' && !doc.inPersonSupported) {
        return false;
      }
      if (q) {
        const haystack = `${doc.name} ${doc.specialty} ${doc.facility} ${doc.qualification}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  },

  async getPatientAppointments(patientId) {
    const localList = readLocalAppointments(patientId);

    if (isSupabaseConfigured && patientId) {
      try {
        const { data, error } = await supabase
          .from('appointments')
          .select('*')
          .eq('patient_id', patientId)
          .order('appointment_date', { ascending: true });

        if (!error && Array.isArray(data)) {
          return data;
        }
      } catch {
        // Fallback smoothly to locally persisted appointments
      }
    }

    return localList;
  },

  async bookAppointment({
    patientId,
    doctorId = null,
    doctorName,
    specialty,
    appointmentDate,
    timeSlot,
    visitType = 'in_person',
    reason = '',
  }) {
    const normalizedType = visitType === 'telemedicine' ? 'telemedicine' : 'in_person';
    const meetingUrl =
      normalizedType === 'telemedicine'
        ? buildMeetingUrl(doctorName, appointmentDate, timeSlot)
        : null;

    const record = {
      id: makeUuidFallback(),
      patient_id: patientId || 'guest',
      doctor_id: doctorId || null,
      doctor_name: doctorName,
      specialty,
      appointment_date: appointmentDate,
      time_slot: timeSlot,
      visit_type: normalizedType,
      status: 'scheduled',
      meeting_url: meetingUrl,
      reason: reason?.trim() || null,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && patientId && patientId !== 'guest') {
      try {
        const { data, error } = await supabase
          .from('appointments')
          .insert({
            patient_id: patientId,
            doctor_id: doctorId || null,
            doctor_name: doctorName,
            specialty,
            appointment_date: appointmentDate,
            time_slot: timeSlot,
            visit_type: normalizedType,
            status: 'scheduled',
            meeting_url: meetingUrl,
            reason: reason?.trim() || null,
          })
          .select()
          .single();

        if (!error && data) {
          return data;
        }
      } catch {
        // Graceful fallback to local persistence when migration 010 isn't applied yet
      }
    }

    const existing = readLocalAppointments(patientId);
    const updated = [record, ...existing];
    writeLocalAppointments(patientId, updated);
    return record;
  },

  async cancelAppointment(appointmentId, patientId) {
    if (isSupabaseConfigured && patientId && patientId !== 'guest') {
      try {
        const { error } = await supabase
          .from('appointments')
          .update({ status: 'cancelled' })
          .eq('id', appointmentId)
          .eq('patient_id', patientId);

        if (!error) {
          // Also sync local cache if present
          const localList = readLocalAppointments(patientId);
          if (localList.length > 0) {
            writeLocalAppointments(
              patientId,
              localList.map((item) =>
                item.id === appointmentId ? { ...item, status: 'cancelled' } : item
              )
            );
          }
          return true;
        }
      } catch {
        // Fallback to local update
      }
    }

    const existing = readLocalAppointments(patientId);
    writeLocalAppointments(
      patientId,
      existing.map((item) =>
        item.id === appointmentId ? { ...item, status: 'cancelled' } : item
      )
    );
    return true;
  },
};
