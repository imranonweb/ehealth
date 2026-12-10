import { describe, it, expect, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

import {
  validateFile,
  validateEmail,
  validatePhone,
  validatePassword,
  MAX_FILE_SIZE,
} from '../lib/validators';
import {
  normalizePatientProfile,
  sanitizePostgrestSearch,
  formatPatientId,
} from '../lib/utils';
import { aiService } from '../services/aiService';
import { parseAiSections, parseInlineTokens, formatPrescriptionForAi, formatReportForAi } from '../lib/aiFormat';
import { appointmentService } from '../services/appointmentService';
import { vitalsService } from '../services/vitalsService';
import {
  ROLES,
  roleConfig,
  canAccessRoute,
  getDefaultRoute,
} from '../lib/permissions';

describe('validators', () => {
  it('accepts valid clinical file formats within size limit', () => {
    expect(validateFile({ name: 'report.pdf', type: 'application/pdf', size: 1024 })).toBeNull();
    expect(validateFile({ name: 'scan.jpg', type: 'image/jpeg', size: 2048 })).toBeNull();
    expect(validateFile({ name: 'rx.png', type: 'image/png', size: 4096 })).toBeNull();
    expect(validateFile({ name: 'xray.webp', type: 'image/webp', size: 4096 })).toBeNull();
  });

  it('rejects unsafe or unsupported file types (.svg, .gif, .exe) and oversized files', () => {
    expect(validateFile({ name: 'xss.svg', type: 'image/svg+xml', size: 512 })).toMatch(/PDF, JPG, PNG, or WEBP/i);
    expect(validateFile({ name: 'anim.gif', type: 'image/gif', size: 512 })).toMatch(/PDF, JPG, PNG, or WEBP/i);
    expect(validateFile({ name: 'payload.exe', type: 'application/octet-stream', size: 512 })).toMatch(/PDF, JPG, PNG, or WEBP/i);
    expect(validateFile({ name: 'huge.pdf', type: 'application/pdf', size: MAX_FILE_SIZE + 1 })).toMatch(/File size must be under/i);
  });

  it('validates email, phone, and password rules', () => {
    expect(validateEmail('patient@ehealth.org.bd')).toBeNull();
    expect(validateEmail('not-an-email')).toBeTruthy();

    expect(validatePhone('+880 1711-000001')).toBeNull();
    expect(validatePhone('', { required: false })).toBeNull();
    expect(validatePhone('', { required: true })).toBeTruthy();
    expect(validatePhone('12345')).toBeTruthy();

    expect(validatePassword('Strong@123')).toBeNull();
    expect(validatePassword('weak')).toBeTruthy();
    expect(validatePassword('NoNumber!')).toBeTruthy();
    expect(validatePassword('NoSpecial1')).toBeTruthy();
  });
});

describe('utils', () => {
  it('normalizes Supabase patient_profiles join payloads across array, object, and null shapes', () => {
    const fromArray = normalizePatientProfile({
      patient_profiles: [
        {
          patient_identifier: 'P-9824F1A2',
          blood_group: 'O+',
          allergies: 'Penicillin',
          emergency_contact: '01711000000',
          is_registered: true,
        },
      ],
    });
    expect(fromArray).toEqual({
      patient_identifier: 'P-9824F1A2',
      blood_group: 'O+',
      allergies: 'Penicillin',
      emergency_contact: '01711000000',
      is_registered: true,
    });

    const fromObject = normalizePatientProfile({
      patient_profiles: {
        patient_identifier: 'P-11223344',
        blood_group: 'A+',
        allergies: null,
        emergency_contact: null,
        is_registered: false,
      },
    });
    expect(fromObject.patient_identifier).toBe('P-11223344');
    expect(fromObject.is_registered).toBe(false);

    const fromNull = normalizePatientProfile(null);
    expect(fromNull).toEqual({
      patient_identifier: null,
      blood_group: null,
      allergies: null,
      emergency_contact: null,
      is_registered: false,
    });
  });

  it('strips PostgREST metacharacters and wildcards from search terms', () => {
    expect(sanitizePostgrestSearch("  rahim%_,().\"'test\\  ")).toBe('rahim test');
    expect(sanitizePostgrestSearch('')).toBe('');
    expect(formatPatientId('p-9824f1a2')).toBe('P-9824F1A2');
  });
});

describe('aiService offline glossary and safety guards', () => {
  it('uses strict word-boundary matching so od/bd never match unrelated words', async () => {
    for (const nonMatchingWord of ['blood', 'sodium', 'thyroid', 'abdominal']) {
      const res = await aiService.explainMedicalContent({
        action: 'explain_term',
        term: nonMatchingWord,
      });
      expect(res.source).toBe('offline');
      expect(res.isUnavailable).toBe(true);
      expect(res.explanation).toBeNull();
    }
  });

  it('matches exact prescription abbreviations like od and bd via local glossary', async () => {
    const odRes = await aiService.explainMedicalContent({ action: 'explain_term', term: 'od' });
    expect(odRes.source).toBe('dictionary');
    expect(odRes.isUnavailable).toBe(false);
    expect(odRes.explanation).toMatch(/Once Daily/i);

    const bdRes = await aiService.explainMedicalContent({ action: 'explain_term', term: 'bd' });
    expect(bdRes.source).toBe('dictionary');
    expect(bdRes.isUnavailable).toBe(false);
    expect(bdRes.explanation).toMatch(/Twice Daily/i);
  });

  it('returns honest unavailable state instead of fabricated clinical prose when offline', async () => {
    const res = await aiService.explainMedicalContent({
      action: 'explain_prescription',
      text: 'Tab Amlodipine 5mg 1+0+0',
    });
    expect(res.source).toBe('offline');
    expect(res.isUnavailable).toBe(true);
    expect(res.explanation).toBeNull();
  });
});

describe('permissions', () => {
  it('assigns teal provenance color to hospital role and prevents /admin redirect loops', () => {
    expect(roleConfig[ROLES.HOSPITAL].color).toBe('teal');
    expect(getDefaultRoute(ROLES.ADMIN)).toBe('/');
    expect(getDefaultRoute(ROLES.PATIENT)).toBe('/patient');
    expect(canAccessRoute(ROLES.DOCTOR, '/doctor/patients')).toBe(true);
    expect(canAccessRoute(ROLES.PATIENT, '/doctor/patients')).toBe(false);
    expect(canAccessRoute(ROLES.PATIENT, '/patient/appointments')).toBe(true);
  });
});

describe('appointmentService and vitalsService offline support', () => {
  it('filters doctors by specialty, consultation mode, and query', async () => {
    const cardio = await appointmentService.listDoctors({ specialty: 'Cardiology' });
    expect(cardio.length).toBeGreaterThan(0);
    expect(cardio.every((d) => d.specialty === 'Cardiology')).toBe(true);

    const telemedOnly = await appointmentService.listDoctors({ mode: 'telemedicine' });
    expect(telemedOnly.every((d) => d.telemedicineSupported)).toBe(true);

    const matched = await appointmentService.listDoctors({ query: 'Farhana' });
    expect(matched.some((d) => d.name.includes('Farhana'))).toBe(true);
  });

  it('books and cancels appointments offline with deterministic telemedicine meeting link', async () => {
    const appt = await appointmentService.bookAppointment({
      patientId: 'test-patient-1',
      doctorName: 'Dr. Farhana Rahman',
      specialty: 'Cardiology',
      appointmentDate: '2026-12-15',
      timeSlot: '11:00 AM',
      visitType: 'telemedicine',
      reason: 'Follow-up BP check',
    });

    expect(appt.status).toBe('scheduled');
    expect(appt.meeting_url).toMatch(/^https:\/\/meet\.jit\.si\/ehealth-consult-/);

    const listed = await appointmentService.getPatientAppointments('test-patient-1');
    expect(listed.some((a) => a.id === appt.id)).toBe(true);

    await appointmentService.cancelAppointment(appt.id, 'test-patient-1');
    const afterCancel = await appointmentService.getPatientAppointments('test-patient-1');
    expect(afterCancel.find((a) => a.id === appt.id)?.status).toBe('cancelled');
  });

  it('reads baseline vitals and logs new patient vital readings offline', async () => {
    const initial = await vitalsService.getPatientVitals('test-patient-vitals');
    expect(initial.length).toBeGreaterThan(0);

    const logged = await vitalsService.logVital('test-patient-vitals', {
      systolic: 116,
      diastolic: 76,
      heart_rate: 70,
      blood_glucose: 5.2,
      weight_kg: 68.0,
      notes: 'Morning fasting check',
    });
    expect(logged.systolic).toBe(116);
    expect(logged.diastolic).toBe(76);

    const updated = await vitalsService.getPatientVitals('test-patient-vitals');
    expect(updated[0].systolic).toBe(116);
  });
});

describe('aiFormat', () => {
  it('parses markdown headings, bullet lists, and inline bold/code tokens', () => {
    const sample = [
      '### What It Means',
      'Helps relax blood vessels cleanly.',
      '',
      '### Key Takeaways',
      '- **Dose**: Take `1+0+0` each morning.',
      '- **Caution**: Monitor readings daily.',
    ].join('\n');

    const sections = parseAiSections(sample);
    expect(sections).toHaveLength(2);
    expect(sections[0].heading).toBe('What It Means');
    expect(sections[0].blocks[0].type).toBe('paragraph');
    expect(sections[1].heading).toBe('Key Takeaways');
    expect(sections[1].blocks[0].type).toBe('bullets');
    expect(sections[1].blocks[0].items).toHaveLength(2);

    const tokens = parseInlineTokens('Take **one** tablet (`5mg`) daily.');
    expect(tokens).toEqual([
      { type: 'text', value: 'Take ' },
      { type: 'bold', value: 'one' },
      { type: 'text', value: ' tablet (' },
      { type: 'code', value: '5mg' },
      { type: 'text', value: ') daily.' },
    ]);
  });

  it('formats structured prescriptions and diagnostic reports for AI reading', () => {
    const rxText = formatPrescriptionForAi({
      diagnosis: 'Essential Hypertension',
      prescription_date: '2026-12-10',
      doctor: { full_name: 'Dr. Farhana Rahman' },
      medications: [
        { name: 'Amlodipine', dosage: '5mg', frequency: '1+0+0', duration: '30 days', instructions: 'After breakfast' },
      ],
      instructions: 'Low salt diet',
    });
    expect(rxText).toContain('Diagnosis: Essential Hypertension');
    expect(rxText).toContain('Amlodipine — 5mg — 1+0+0 — 30 days — After breakfast');
    expect(rxText).toContain('Advice / Instructions: Low salt diet');

    const repText = formatReportForAi({
      test_name: 'Complete Blood Count',
      test_category: 'Hematology',
      test_results: [{ parameter: 'Hemoglobin', value: '13.5', unit: 'g/dL', referenceRange: '12-16', flag: 'Normal' }],
      summary: 'Within expected range',
    });
    expect(repText).toContain('Test: Complete Blood Count');
    expect(repText).toContain('Hemoglobin: 13.5 g/dL');
  });
});
