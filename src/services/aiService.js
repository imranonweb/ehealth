import { supabase, isSupabaseConfigured } from '../lib/supabase';

const DISCLAIMER =
  'Educational information only. Always confirm medical instructions, diagnoses, and test results with your licensed healthcare professional.';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const fallbackDictionary = {
  'hypertension': 'Hypertension is persistent high blood pressure (often above 130/80 mmHg). Over time, managing it with lifestyle habits and prescribed medication protects your heart, kidneys, and brain.',
  'hypertension stage 1': 'Hypertension Stage 1 refers to mildly elevated blood pressure (typically systolic 130–139 or diastolic 80–89 mmHg). Physicians commonly recommend reduced salt intake, physical activity, and monitoring.',
  'dyslipidemia': 'Dyslipidemia means having abnormal levels of fats (cholesterol or triglycerides) in your blood, such as high LDL cholesterol, which can often be managed through diet, exercise, and prescribed lipid-lowering therapy.',
  'hba1c': 'HbA1c (Glycated Hemoglobin) measures your average blood sugar control over the previous 2 to 3 months, helping doctors monitor diabetes management.',
  'complete blood count': 'A Complete Blood Count (CBC) measures red blood cells (oxygen transport), white blood cells (immune defense), and platelets (clotting) to check general health and screen for anemia or infection.',
  'cbc': 'A Complete Blood Count (CBC) measures red blood cells (oxygen transport), white blood cells (immune defense), and platelets (clotting) to check general health and screen for anemia or infection.',
  'subclinical hypothyroidism': 'Subclinical hypothyroidism occurs when Thyroid Stimulating Hormone (TSH) is mildly elevated while free thyroid hormones remain within normal range. Your doctor determines whether monitoring or medication is needed.',
  'prn': 'PRN (Pro Re Nata) is a clinical abbreviation meaning "as needed" — take this medicine only when symptoms like pain or fever occur, respecting the maximum daily limit set by your doctor.',
  'od': 'OD (Once Daily) means taking a medication one time per day at a consistent schedule.',
  'bd': 'BD (Twice Daily) means taking a medication two times per day, usually spaced about 12 hours apart.',
  'tds': 'TDS (Three Times Daily) means taking a medication three times per day, typically spaced roughly 8 hours apart.',
  'stat': 'STAT means "immediately" — a single urgent dose to be given right away.',
  'amlodipine': 'Amlodipine is a calcium channel blocker commonly prescribed to help lower high blood pressure and prevent certain types of chest pain (angina) by relaxing blood vessels.',
  'metformin': 'Metformin is a widely prescribed oral medication for type 2 diabetes that lowers blood sugar by reducing liver glucose production and improving insulin sensitivity.',
  'lipid profile': 'A Lipid Profile measures total cholesterol, LDL ("bad" cholesterol), HDL ("good" cholesterol), and triglycerides to help assess cardiovascular risk.',
  'tsh': 'TSH (Thyroid Stimulating Hormone) is a blood test used to evaluate how well your thyroid gland is functioning.',
};

function findGlossaryMatch(input) {
  const normalized = (input || '').trim().toLowerCase();
  if (!normalized) return null;

  if (fallbackDictionary[normalized]) {
    return fallbackDictionary[normalized];
  }

  // Match longer phrases first, using strict word boundaries so 'od'/'bd' never match 'blood', 'sodium', 'thyroid', or 'abdominal'
  const sortedKeys = Object.keys(fallbackDictionary).sort((a, b) => b.length - a.length);
  const matchedKey = sortedKeys.find((k) =>
    new RegExp(`\\b${escapeRegex(k)}\\b`, 'i').test(normalized)
  );

  return matchedKey ? fallbackDictionary[matchedKey] : null;
}

async function extractInvokeError(error, data) {
  if (data?.error) return data.error;

  const ctx = error?.context;
  if (ctx && typeof ctx.clone === 'function') {
    const status = ctx.status;
    try {
      const payload = await ctx.clone().json();
      const detail = payload?.error || payload?.message || payload?.msg;
      if (detail) return status ? `${status}: ${detail}` : detail;
    } catch {
      try {
        const text = await ctx.text();
        if (text) return status ? `${status}: ${text.slice(0, 140)}` : text.slice(0, 140);
      } catch {
        // Ignore body read failures and fall back to error.message
      }
    }
  }

  return error?.message || 'Edge Function unavailable';
}

export const aiService = {
  /**
   * Request a safe educational explanation via the live Supabase `gemini-ai` Edge Function
   * with an explicit session JWT header. Falls back to the local medical glossary only when
   * live AI is unavailable, never fabricating reassuring clinical prose.
   */
  async explainMedicalContent({ action = 'explain_term', term, text, fileData = null, storagePath = null, language = 'en' }) {
    const targetInput = (action === 'explain_term' ? term : text) || '';
    const trimmedInput = targetInput.trim();
    const hasFile = Boolean(fileData?.base64 && fileData?.mimeType && action !== 'explain_term');
    const cleanStoragePath = typeof storagePath === 'string' && action !== 'explain_term' ? storagePath.trim() : '';

    if (!trimmedInput && !hasFile && !cleanStoragePath) {
      return {
        explanation: null,
        disclaimer: DISCLAIMER,
        source: 'offline',
        isUnavailable: true,
        errorReason: null,
      };
    }

    let errorReason = null;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;

        const { data, error } = await supabase.functions.invoke('gemini-ai', {
          body: {
            action,
            term,
            text: trimmedInput,
            ...(hasFile ? { fileData: { mimeType: fileData.mimeType, base64: fileData.base64 } } : {}),
            ...(cleanStoragePath ? { storagePath: cleanStoragePath } : {}),
            language,
          },
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        });

        if (!error && data?.explanation) {
          return {
            explanation: data.explanation,
            disclaimer: data.disclaimer || DISCLAIMER,
            source: 'gemini',
            model: data.model || 'gemini-3.8-flash',
            isUnavailable: false,
            errorReason: null,
          };
        }

        errorReason = await extractInvokeError(error, data);
      } catch (err) {
        errorReason = err?.message || 'Unable to reach live AI service';
        console.warn('[aiService] Live AI edge function unavailable, checking local glossary:', err);
      }
    }

    if (action === 'explain_term') {
      const glossaryMatch = findGlossaryMatch(trimmedInput);
      if (glossaryMatch) {
        return {
          explanation: glossaryMatch,
          disclaimer: DISCLAIMER,
          source: 'dictionary',
          isUnavailable: false,
          errorReason,
        };
      }
    }

    return {
      explanation: null,
      disclaimer: DISCLAIMER,
      source: 'offline',
      isUnavailable: true,
      errorReason,
    };
  },
};
