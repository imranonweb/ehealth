import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles, Pill, FlaskConical, AlertTriangle, Search, BookOpen,
  Lock, Info, CheckCircle2, Upload, X, FileText,
} from 'lucide-react';
import { aiService } from '../../services/aiService';
import { patientService } from '../../services/patientService';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { formatPrescriptionForAi, formatReportForAi } from '../../lib/aiFormat';
import { formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/shadcn/Badge';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/shadcn/Tabs';
import { AiResponseCard } from '../../components/ai/AiResponseCard';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];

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

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const base64 = res.includes(',') ? res.split(',')[1] : res;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file'));
    reader.readAsDataURL(file);
  });
}

export function PatientAiAssistant() {
  const { profile } = useAuth();
  const { language, t } = useLanguage();
  const { error: toastError } = useToast();
  const [searchParams] = useSearchParams();

  const initialTabParam = searchParams.get('tab');
  const rxIdParam = searchParams.get('rxId');
  const reportIdParam = searchParams.get('reportId');

  const initialTool =
    initialTabParam === 'prescription' || rxIdParam
      ? 'prescription'
      : initialTabParam === 'report' || reportIdParam
        ? 'report'
        : 'term';

  const [selectedTool, setSelectedTool] = useState(initialTool);
  const [queryTerm, setQueryTerm] = useState('');
  const [termResult, setTermResult] = useState(null);
  const [inputText, setInputText] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const [attachedStoragePath, setAttachedStoragePath] = useState(null);
  const [explanationOutput, setExplanationOutput] = useState(null);
  const [savedPrescriptions, setSavedPrescriptions] = useState([]);
  const [savedReports, setSavedReports] = useState([]);
  const [aiStatus, setAiStatus] = useState({
    source: null,
    model: null,
    disclaimer: null,
    isUnavailable: false,
    errorReason: null,
  });
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef(null);
  const autoTriggeredRef = useRef(false);
  const profileId = profile?.id;

  const runExplanation = useCallback(async ({ action, text, fileData = null, storagePath = null }) => {
    setLoading(true);
    setAiStatus({ source: null, model: null, disclaimer: null, isUnavailable: false, errorReason: null });
    try {
      const res = await aiService.explainMedicalContent({
        action,
        text,
        fileData,
        storagePath,
        language,
      });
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
  }, [language]);

  useEffect(() => {
    if (!profileId) return undefined;
    let active = true;

    async function loadVaultRecords() {
      try {
        const [rxRes, repRes] = await Promise.all([
          patientService.getPrescriptions({ perPage: 8 }),
          patientService.getDiagnosticReports({ perPage: 8 }),
        ]);
        if (!active) return;

        const rxList = rxRes?.prescriptions || [];
        const repList = repRes?.reports || [];
        setSavedPrescriptions(rxList);
        setSavedReports(repList);

        if (!autoTriggeredRef.current) {
          if (rxIdParam) {
            autoTriggeredRef.current = true;
            const match = rxList.find((r) => r.id === rxIdParam) || await patientService.getPrescriptionById(rxIdParam).catch(() => null);
            const formatted = formatPrescriptionForAi(match);
            const storagePath = match?.document_path || null;
            if ((formatted || storagePath) && active) {
              setSelectedTool('prescription');
              setInputText(formatted);
              setAttachedStoragePath(storagePath);
              runExplanation({ action: 'explain_prescription', text: formatted, storagePath });
            }
          } else if (reportIdParam) {
            autoTriggeredRef.current = true;
            const match = repList.find((r) => r.id === reportIdParam) || await patientService.getDiagnosticReportById(reportIdParam).catch(() => null);
            const formatted = formatReportForAi(match);
            const storagePath = match?.document_path || null;
            if ((formatted || storagePath) && active) {
              setSelectedTool('report');
              setInputText(formatted);
              setAttachedStoragePath(storagePath);
              runExplanation({ action: 'explain_report', text: formatted, storagePath });
            }
          }
        }
      } catch (err) {
        console.warn('Could not load saved vault records for AI assistant:', err);
      }
    }

    loadVaultRecords();
    return () => {
      active = false;
    };
  }, [profileId, rxIdParam, reportIdParam, runExplanation]);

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

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_UPLOAD_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) {
      toastError(t('ai.uploadError'));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      setAttachedStoragePath(null);
      setAttachedFile({
        name: file.name,
        mimeType: file.type,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        base64,
      });
    } catch {
      toastError(t('ai.uploadError'));
    }
  };

  const handleGenerateExplanation = async () => {
    if (!inputText.trim() && !attachedFile && !attachedStoragePath) return;
    const action = selectedTool === 'prescription' ? 'explain_prescription' : 'explain_report';
    await runExplanation({
      action,
      text: inputText.trim(),
      fileData: attachedFile ? { mimeType: attachedFile.mimeType, base64: attachedFile.base64 } : null,
      storagePath: attachedStoragePath,
    });
  };

  const handlePickSavedPrescription = async (presc) => {
    const formatted = formatPrescriptionForAi(presc);
    const storagePath = presc?.document_path || null;
    setAttachedFile(null);
    setAttachedStoragePath(storagePath);
    setInputText(formatted);
    await runExplanation({ action: 'explain_prescription', text: formatted, storagePath });
  };

  const handlePickSavedReport = async (report) => {
    const formatted = formatReportForAi(report);
    const storagePath = report?.document_path || null;
    setAttachedFile(null);
    setAttachedStoragePath(storagePath);
    setInputText(formatted);
    await runExplanation({ action: 'explain_report', text: formatted, storagePath });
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
            setAttachedFile(null);
            setAttachedStoragePath(null);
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

          {/* Real Vault Prescriptions / Reports Picker */}
          {selectedTool === 'prescription' && savedPrescriptions.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <span className="label" style={{ display: 'block', marginBottom: 8 }}>
                {t('ai.savedRxLabel')}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {savedPrescriptions.map((rx) => (
                  <button
                    key={rx.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem' }}
                    onClick={() => handlePickSavedPrescription(rx)}
                    disabled={loading}
                  >
                    <Pill size={13} color="var(--color-blue)" />
                    {rx.diagnosis || 'Prescription'} · {formatDate(rx.prescription_date)}
                    {rx.document_path && (
                      <Badge variant="emerald" style={{ marginLeft: 4 }}>
                        {t('ai.scanBadge')}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedTool === 'report' && savedReports.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <span className="label" style={{ display: 'block', marginBottom: 8 }}>
                {t('ai.savedReportLabel')}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {savedReports.map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem' }}
                    onClick={() => handlePickSavedReport(rep)}
                    disabled={loading}
                  >
                    <FlaskConical size={13} color="var(--color-purple)" />
                    {rep.test_name} · {formatDate(rep.report_date)}
                    {rep.document_path && (
                      <Badge variant="emerald" style={{ marginLeft: 4 }}>
                        {t('ai.scanBadge')}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Upload Prescription Image or PDF Scanner */}
          <div
            style={{
              padding: '12px 16px',
              marginBottom: 14,
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--md-surface-container-low)',
              border: '1px dashed var(--border-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ minWidth: 0, flex: '1 1 240px' }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {t('ai.uploadLabel')}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {t('ai.uploadHint')}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              {attachedFile ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--accent-subtle)',
                    color: 'var(--accent-text)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  <FileText size={14} />
                  <span>{attachedFile.name} ({attachedFile.sizeKb} KB)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label={t('ai.removeFile')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: 0, display: 'flex' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : attachedStoragePath ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--accent-subtle)',
                    color: 'var(--accent-text)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  <FileText size={14} />
                  <span>{t('ai.storedScanBadge')}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedStoragePath(null)}
                    aria-label={t('ai.removeFile')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: 0, display: 'flex' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} /> {t('ai.uploadBtn')}
                </button>
              )}
            </div>
          </div>

          <p style={{ fontSize: '0.84375rem', color: 'var(--text-muted)', marginBottom: 10 }}>
            {t('ai.pasteSub')}
          </p>

          {/* Sample Prompt Chips */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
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
              disabled={!inputText.trim() && !attachedFile && !attachedStoragePath}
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
