import { useState, useEffect, useCallback } from 'react';
import { HeartPulse, Activity, Droplets, Scale, Plus } from 'lucide-react';
import { vitalsService } from '../../services/vitalsService';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useToast } from '../../contexts/ToastContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatRelativeDate } from '../../lib/utils';

function MiniSparkline({ values, stroke }) {
  const valid = values.filter((v) => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length < 2) return null;

  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const range = max - min || 1;
  const width = 88;
  const height = 28;

  const points = valid
    .slice()
    .reverse()
    .map((val, idx, arr) => {
      const x = (idx / (arr.length - 1)) * width;
      const y = height - 4 - ((val - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function HealthTrackingWidgets({ patientId }) {
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();
  const [vitals, setVitals] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    systolic: '120',
    diastolic: '80',
    heart_rate: '72',
    blood_glucose: '5.5',
    weight_kg: '68.5',
    notes: '',
  });

  const loadVitals = useCallback(async () => {
    const rows = await vitalsService.getPatientVitals(patientId);
    setVitals(rows || []);
  }, [patientId]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadVitals();
    });
  }, [loadVitals]);

  const latest = vitals[0] || null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await vitalsService.logVital(patientId, form);
      setVitals((prev) => [created, ...prev].slice(0, 12));
      setModalOpen(false);
      success('Vitals recorded to your health tracker');
    } catch (err) {
      toastError(err?.message || 'Could not save vital signs.');
    } finally {
      setSaving(false);
    }
  };

  const metrics = [
    {
      label: t('vitals.bp'),
      value: latest?.systolic && latest?.diastolic ? `${latest.systolic}/${latest.diastolic}` : '120/80',
      unit: 'mmHg',
      icon: Activity,
      toneBg: 'var(--color-teal-bg)',
      toneColor: 'var(--color-teal)',
      series: vitals.map((v) => v.systolic),
    },
    {
      label: t('vitals.hr'),
      value: latest?.heart_rate ?? 72,
      unit: 'bpm',
      icon: HeartPulse,
      toneBg: 'var(--color-success-bg)',
      toneColor: 'var(--color-success)',
      series: vitals.map((v) => v.heart_rate),
    },
    {
      label: t('vitals.glucose'),
      value: latest?.blood_glucose ?? 5.5,
      unit: 'mmol/L',
      icon: Droplets,
      toneBg: 'var(--color-blue-bg)',
      toneColor: 'var(--color-blue)',
      series: vitals.map((v) => Number(v.blood_glucose)),
    },
    {
      label: t('vitals.weight'),
      value: latest?.weight_kg ?? 68.5,
      unit: 'kg',
      icon: Scale,
      toneBg: 'var(--accent-subtle)',
      toneColor: 'var(--accent)',
      series: vitals.map((v) => Number(v.weight_kg)),
    },
  ];

  return (
    <section aria-label={t('vitals.title')} style={{ marginBottom: 'var(--sp-5)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-3)', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 className="section-title">{t('vitals.title')}</h2>
          <p className="caption">
            {latest?.recorded_at ? `${t('vitals.lastUpdated')} ${formatRelativeDate(latest.recorded_at)}` : t('vitals.subtitleDefault')}
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(true)}>
          <Plus size={14} /> {t('vitals.logBtn')}
        </button>
      </div>

      <div className="vitals-sliding-grid">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="glass-card vitals-sliding-card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', background: m.toneBg, color: m.toneColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={16} aria-hidden="true" />
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {m.label}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <span style={{ fontSize: '1.375rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {m.value}
                  </span>{' '}
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {m.unit}
                  </span>
                </div>
                <MiniSparkline values={m.series} stroke={m.toneColor} />
              </div>
            </div>
          );
        })}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('vitals.modalTitle')} size="sm">
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label className="field-label" htmlFor="vital-sys">Systolic (mmHg)</label>
              <input
                id="vital-sys"
                type="number"
                min={60}
                max={260}
                className="input"
                value={form.systolic}
                onChange={(e) => setForm((p) => ({ ...p, systolic: e.target.value }))}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="vital-dia">Diastolic (mmHg)</label>
              <input
                id="vital-dia"
                type="number"
                min={40}
                max={160}
                className="input"
                value={form.diastolic}
                onChange={(e) => setForm((p) => ({ ...p, diastolic: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid-3" style={{ gap: 10 }}>
            <div className="field">
              <label className="field-label" htmlFor="vital-hr">Heart Rate</label>
              <input
                id="vital-hr"
                type="number"
                min={30}
                max={220}
                className="input"
                value={form.heart_rate}
                onChange={(e) => setForm((p) => ({ ...p, heart_rate: e.target.value }))}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="vital-bg">Glucose</label>
              <input
                id="vital-bg"
                type="number"
                step="0.1"
                min={2}
                max={35}
                className="input"
                value={form.blood_glucose}
                onChange={(e) => setForm((p) => ({ ...p, blood_glucose: e.target.value }))}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="vital-wt">Weight (kg)</label>
              <input
                id="vital-wt"
                type="number"
                step="0.1"
                min={2}
                max={300}
                className="input"
                value={form.weight_kg}
                onChange={(e) => setForm((p) => ({ ...p, weight_kg: e.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="vital-notes">Notes (optional)</label>
            <input
              id="vital-notes"
              type="text"
              className="input"
              maxLength={120}
              placeholder="e.g. Fasting morning reading"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" isLoading={saving} loadingLabel={t('common.loading')}>
              {t('vitals.saveBtn')}
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
