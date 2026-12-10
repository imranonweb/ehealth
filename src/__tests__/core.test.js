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
  });
});
