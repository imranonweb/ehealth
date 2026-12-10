import { useState } from 'react';
import {
  Sparkles, Pill, FlaskConical, AlertTriangle, Search, BookOpen, Lock, Info, CheckCircle2,
} from 'lucide-react';
import { aiService } from '../../services/aiService';
import { useLanguage } from '../../contexts/LanguageContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/shadcn/Badge';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/shadcn/Tabs';
import { AiResponseCard } from '../../components/ai/AiResponseCard';

const sampleTerms = [
  {
    term: 'Hypertension Stage 1',
    meaning: '### What It Means\nConsistently elevated blood pressure (typically systolic 130–139 or diastolic 80–89 mmHg).\n\n### Key Takeaways\n- **Daily Habits**: Reducing salt intake and regular walking often help lower readings.\n- **Medication**: Physicians sometimes prescribe medicines such as Amlodipine or Losartan.\n\n### Questions for Your Doctor\n- What target blood pressure range should I aim for at home?',
    category: 'Cardiovascular',
  },
  {
    term: 'Dyslipidemia',
    meaning: '### What It Means\nAn imbalance of cholesterol or fats (lipids) in the bloodstream, often involving higher LDL cholesterol or triglycerides.\n\n### Key Takeaways\n- **Nutrition**: Limiting fried and saturated fats supports healthier lipid levels.\n- **Monitoring**: Repeat fasting lipid panels help track progress over time.\n\n### Questions for Your Doctor\n- How often should I repeat my Lipid Profile blood test?',
    category: 'Metabolic',
  },
  {
    term: 'Complete Blood Count (CBC)',
    meaning: '### What It Means\nA routine blood test evaluating red blood cells, white blood cells, and platelets.\n\n### Key Takeaways\n- **Red Cells & Hemoglobin**: Carry oxygen across the body and screen for anemia.\n- **White Cells & Platelets**: Support immune defense and normal blood clotting.\n\n### Questions for Your Doctor\n- Are any specific CBC values outside the lab reference range for my age?',
    category: 'Hematology',
  },
  {
    term: 'Subclinical Hypothyroidism',
    meaning: '### What It Means\nA mild thyroid state where Thyroid Stimulating Hormone (TSH) is slightly raised while free thyroid hormones remain normal.\n\n### Key Takeaways\n- **Symptoms**: Some people feel mild fatigue or notice no symptoms at all.\n- **Management**: Doctors decide between periodic monitoring or low-dose Levothyroxine.\n\n### Questions for Your Doctor\n- Should we monitor TSH again or start thyroid hormone support now?',
    category: 'Endocrinology',
  },
  {
    term: 'PRN (Pro Re Nata)',
    meaning: '### What It Means\nA clinical prescription abbreviation meaning **"as needed"** rather than on a fixed daily clock.\n\n### Key Takeaways\n- **Symptom Triggered**: Take only when targeted symptoms such as fever or pain appear.\n- **Maximum Limit**: Never exceed the maximum daily tablet count written by your physician.\n\n### Questions for Your Doctor\n- What is the minimum gap between doses and maximum daily limit?',
    category: 'Prescription Term',
  },
];

const samplePrescriptions = [
  {
    label: 'Amlodipine + Atorvastatin',
    text: 'Tab Amlodipine 5mg (1+0+0) after breakfast for 30 days; Tab Atorvastatin 10mg (0+0+1) at night; low salt diet, review after 1 month.',
  },
  {
    label: 'Metformin 500mg BD',
    text: 'Tab Metformin 500mg (1+0+1) with meals for 60 days; Tab Paracetamol 500mg PRN for body ache; check Fasting Blood Sugar and HbA1c before follow-up.',
  },
];

const sampleReports = [
  {
    label: 'HbA1c + Fasting Glucose',
    text: 'Fasting Blood Glucose: 6.8 mmol/L, HbA1c: 6.4%, Serum Creatinine: 0.9 mg/dL, SGPT (ALT): 28 U/L.',
  },
  {
    label: 'CBC & Thyroid Panel',
    text: 'Hemoglobin: 11.4 g/dL, WBC: 7,400 /cmm, Platelets: 245,000 /cmm, TSH: 5.8 mIU/L.',
  },
];

export function PatientAiAssistant() {
  const { language, t } = useLanguage();
  const [selectedTool, setSelectedTool] = useState('term');
  const [queryTerm, setQueryTerm] = useState('');
  const [termResult, setTermResult] = useState(null);
  const [inputText, setInputText] = useState('');
  const [explanationOutput, setExplanationOutput] = useState(null);
  const [aiStatus, setAiStatus] = useState({
    source: null,
    model: null,
    disclaimer: null,
    isUnavailable: false,
    errorReason: null,
  });
  const [loading, setLoading] = useState(false);

  const handleLookupTerm = async (termObj) => {
    setQueryTerm(termObj.term);
    setLoading(true);
    setAiStatus({ source: null, model: null, disclaimer: null, isUnavailable: false, errorReason: null });
    try {
      const res = await aiService.explainMedicalContent({ action: 'explain_term', term: termObj.term, language });
      setAiStatus({
        source: res.source,
        model: res.model || null,
        disclaimer: res.disclaimer || null,
        isUnavailable: Boolean(res.isUnavailable),
        errorReason: res.errorReason || null,
      });
      setTermResult({
        term: termObj.term,
        meaning: res.explanation || termObj.meaning,
        category: termObj.category || 'Clinical Term',
        source: res.explanation ? res.source : 'dictionary',
        model: res.model || null,
        disclaimer: res.disclaimer || null,
        isUnavailable: Boolean(res.isUnavailable && !termObj.meaning),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSearchCustomTerm = async (e) => {
    e.preventDefault();
    if (!queryTerm.trim()) return;

    setLoading(true);
    setAiStatus({ source: null, model: null, disclaimer: null, isUnavailable: false, errorReason: null });
    try {
      const res = await aiService.explainMedicalContent({ action: 'explain_term', term: queryTerm.trim(), language });
      setAiStatus({
        source: res.source,
        model: res.model || null,
        disclaimer: res.disclaimer || null,
        isUnavailable: Boolean(res.isUnavailable),
        errorReason: res.errorReason || null,
      });
      setTermResult({
        term: queryTerm.trim(),
        meaning: res.explanation,
        category: 'Clinical Terminology',
        source: res.source,
        model: res.model || null,
        disclaimer: res.disclaimer || null,
        isUnavailable: Boolean(res.isUnavailable),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateExplanation = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setAiStatus({ source: null, model: null, disclaimer: null, isUnavailable: false, errorReason: null });
    try {
      const action = selectedTool === 'prescription' ? 'explain_prescription' : 'explain_report';
      const res = await aiService.explainMedicalContent({ action, text: inputText.trim(), language });
      setAiStatus({
        source: res.source,
        model: res.model || null,
        disclaimer: res.disclaimer || null,
        isUnavailable: Boolean(res.isUnavailable),
        errorReason: res.errorReason || null,
      });
      setExplanationOutput(res.explanation);
    } finally {
      setLoading(false);
    }
  };

  const activeSamples = selectedTool === 'prescription' ? samplePrescriptions : sampleReports;

  return (
    <div className="dashboard-container" style={{ maxWidth: 980 }}>
      {/* Material You Hero Header */}
      <div
        className="card"
        style={{
          padding: 'clamp(20px, 3vw, 28px)',
          marginBottom: 'var(--sp-5)',
          borderRadius: 'var(--radius-xl)',
          background: 'radial-gradient(circle at 85% 15%, rgba(5, 150, 105, 0.14), transparent 45%), radial-gradient(circle at 10% 90%, rgba(2, 132, 199, 0.10), transparent 45%), var(--bg-surface)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <Badge variant="emerald">
            <Sparkles size={13} style={{ marginRight: 5 }} /> {t('ai.badge')}
          </Badge>
          <Badge variant="outline">{t('ai.nonDiagnostic')}</Badge>
        </div>
        <h1
          className="page-title"
          style={{
            fontFamily: "'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif",
            fontSize: 'clamp(1.45rem, 3vw, 2rem)',
            marginBottom: 6,
          }}
        >
          {t('ai.title')}
        </h1>
        <p className="page-sub" style={{ maxWidth: 680, margin: 0 }}>
          {t('ai.subtitle')}
        </p>
      </div>

      {/* Mandatory Safety Notice */}
      <div
        className="card"
        style={{
          padding: '16px 20px',
          marginBottom: 'var(--sp-5)',
          backgroundColor: 'var(--color-warning-bg)',
          border: '1.5px solid rgba(217, 119, 6, 0.38)',
          borderRadius: 'var(--radius-xl)',
        }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <AlertTriangle size={20} color="var(--color-warning)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <h4 style={{ margin: '0 0 4px', fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('ai.disclaimerTitle')}
            </h4>
            <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.55 }}>
              <strong>{t('ai.disclaimerPrimary')}</strong>
            </p>
            <div style={{ marginTop: 6, fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t('ai.disclaimerSecondary')}
            </div>
          </div>
        </div>
      </div>

      {/* Live Gemini Status or Offline Glossary Banner */}
      {aiStatus.source === 'gemini' && (
        <div
          className="card"
          role="status"
          style={{
            padding: '12px 18px',
            marginBottom: 'var(--sp-5)',
            backgroundColor: 'var(--color-success-bg)',
            border: '1px solid rgba(5, 150, 105, 0.28)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle2 size={18} color="var(--color-success)" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {t('ai.connectedBadge')}
            </span>
          </div>
          {aiStatus.model && <Badge variant="emerald">{aiStatus.model}</Badge>}
        </div>
      )}

      {(aiStatus.source === 'offline' || aiStatus.source === 'dictionary') && (
        <div
          className="card"
          role="status"
          style={{
            padding: '12px 18px',
            marginBottom: 'var(--sp-5)',
            backgroundColor: 'var(--color-blue-bg)',
            border: '1px solid rgba(2, 132, 199, 0.25)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Info size={18} color="var(--color-blue)" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {t('ai.offlineBanner')}
            </span>
          </div>
          {aiStatus.errorReason && (
            <span className="caption">({aiStatus.errorReason})</span>
          )}
        </div>
      )}

      {/* Shadcn Tool Selector Tabs */}
      <div style={{ marginBottom: 'var(--sp-5)' }}>
        <Tabs
          value={selectedTool}
          onValueChange={(val) => {
            setSelectedTool(val);
            setExplanationOutput(null);
            setAiStatus({ source: null, model: null, disclaimer: null, isUnavailable: false, errorReason: null });
          }}
        >
          <TabsList>
            <TabsTrigger value="term">
              <BookOpen size={15} /> {t('ai.tabTerm')}
            </TabsTrigger>
            <TabsTrigger value="prescription">
              <Pill size={15} /> {t('ai.tabRx')}
            </TabsTrigger>
            <TabsTrigger value="report">
              <FlaskConical size={15} /> {t('ai.tabReport')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Tool 1: Medical Term Lookup */}
      {selectedTool === 'term' && (
        <div className="card" style={{ padding: 'clamp(20px, 3vw, 28px)', borderRadius: 'var(--radius-xl)' }}>
          <h3
            style={{
              fontFamily: "'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif",
              fontSize: '1.0625rem',
              fontWeight: 700,
              marginBottom: 8,
            }}
          >
            {t('ai.termCardTitle')}
          </h3>
          <p style={{ fontSize: '0.84375rem', color: 'var(--text-muted)', marginBottom: 16 }}>
            {t('ai.termCardSub')}
          </p>

          <form onSubmit={handleSearchCustomTerm} style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
            <div className="input-icon-wrap" style={{ flex: '1 1 240px' }}>
              <Search size={16} className="input-icon" />
              <input
                type="text"
                className="input"
                placeholder={t('ai.termPlaceholder')}
                value={queryTerm}
                onChange={(e) => setQueryTerm(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <Button type="submit" variant="primary" size="md" isLoading={loading} loadingLabel={t('ai.analyzingBtn')}>
              {t('ai.termLookupBtn')}
            </Button>
          </form>

          {/* Quick Clickable Suggestions */}
          <div style={{ marginBottom: 8 }}>
            <span className="label" style={{ display: 'block', marginBottom: 8 }}>
              {t('ai.commonTermsLabel')}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {sampleTerms.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleLookupTerm(item)}
                  className={`btn btn-sm ${queryTerm === item.term ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.8125rem' }}
                >
                  {item.term}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="skeleton" style={{ height: 24, width: '40%' }} />
              <div className="skeleton" style={{ height: 78, borderRadius: 'var(--radius-lg)' }} />
              <div className="skeleton" style={{ height: 92, borderRadius: 'var(--radius-lg)' }} />
            </div>
          )}

          {!loading && termResult?.meaning && (
            <AiResponseCard
              title={termResult.term}
              badgeText={termResult.category}
              content={termResult.meaning}
              source={termResult.source}
              model={termResult.model}
              disclaimer={termResult.disclaimer || aiStatus.disclaimer}
            />
          )}

          {!loading && termResult && !termResult.meaning && (
            <div
              style={{
                marginTop: 20,
                padding: '16px 20px',
                backgroundColor: 'var(--color-warning-bg)',
                border: '1.5px solid rgba(217, 119, 6, 0.35)',
                borderRadius: 'var(--radius-lg)',
                fontSize: '0.84375rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
              }}
            >
              {t('ai.noMatchTerm')}
            </div>
          )}
        </div>
      )}

      {/* Tool 2 & 3: Prescription & Lab Report Decoder */}
      {(selectedTool === 'prescription' || selectedTool === 'report') && (
        <div className="card" style={{ padding: 'clamp(20px, 3vw, 28px)', borderRadius: 'var(--radius-xl)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <Sparkles size={20} color="var(--accent)" />
            <h3
              style={{
                fontFamily: "'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif",
                fontSize: '1.0625rem',
                fontWeight: 700,
                margin: 0,
              }}
            >
              {selectedTool === 'prescription' ? t('ai.rxCardTitle') : t('ai.reportCardTitle')}
            </h3>
          </div>

          <p style={{ fontSize: '0.84375rem', color: 'var(--text-muted)', marginBottom: 12 }}>
            {t('ai.pasteSub')}
          </p>

          {/* Sample Prompt Chips */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            <span className="caption" style={{ fontWeight: 600 }}>{t('ai.sampleLabel')}:</span>
            {activeSamples.map((sample) => (
              <button
                key={sample.label}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.75rem' }}
                onClick={() => setInputText(sample.text)}
              >
                {sample.label}
              </button>
            ))}
          </div>

          <textarea
            className="textarea"
            placeholder={selectedTool === 'prescription' ? t('ai.rxPlaceholder') : t('ai.reportPlaceholder')}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            style={{ minHeight: 118, marginBottom: 14 }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span className="caption" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Lock size={13} aria-hidden="true" /> {t('ai.safetyNote')}
            </span>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleGenerateExplanation}
              isLoading={loading}
              loadingLabel={t('ai.analyzingBtn')}
              disabled={!inputText.trim()}
            >
              {t('ai.generateBtn')}
            </Button>
          </div>

          {loading && (
            <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="skeleton" style={{ height: 24, width: '45%' }} />
              <div className="skeleton" style={{ height: 84, borderRadius: 'var(--radius-lg)' }} />
              <div className="skeleton" style={{ height: 100, borderRadius: 'var(--radius-lg)' }} />
            </div>
          )}

          {!loading && explanationOutput && (
            <AiResponseCard
              title={t('ai.aiOutputTitle')}
              badgeText={selectedTool === 'prescription' ? t('ai.tabRx') : t('ai.tabReport')}
              content={explanationOutput}
              source={aiStatus.source || 'gemini'}
              model={aiStatus.model}
              disclaimer={aiStatus.disclaimer}
            />
          )}

          {!explanationOutput && aiStatus.isUnavailable && !loading && (
            <div
              style={{
                marginTop: 20,
                padding: '16px 20px',
                backgroundColor: 'var(--color-warning-bg)',
                border: '1.5px solid rgba(217, 119, 6, 0.35)',
                borderRadius: 'var(--radius-lg)',
                fontSize: '0.84375rem',
                color: 'var(--text-primary)',
                lineHeight: 1.6,
              }}
            >
              {t('ai.noOfflineComplex')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
