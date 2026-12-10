import { Link } from 'react-router-dom';
import { Sparkles, Pill, ArrowRight } from 'lucide-react';
import { parseMedications } from '../../lib/utils';
import { Badge } from '../ui/shadcn/Badge';

/**
 * Multi-segment Material You proportion widget used across role dashboards.
 */
export function BreakdownWidget({ title, badge, items = [], action }) {
  const total = items.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  return (
    <div
      className="card"
      style={{
        padding: '18px 20px',
        borderRadius: 'var(--radius-xl)',
        backgroundColor: 'var(--md-surface-container-low)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
          {title}
        </h3>
        {badge && <Badge variant="emerald">{badge}</Badge>}
      </div>

      {/* Segmented proportion bar */}
      <div
        aria-hidden="true"
        style={{
          height: 10,
          borderRadius: 'var(--radius-full)',
          backgroundColor: 'var(--bg-surface-muted)',
          overflow: 'hidden',
          display: 'flex',
          gap: total > 0 ? 2 : 0,
        }}
      >
        {total > 0 &&
          items
            .filter((item) => item.value > 0)
            .map((item) => (
              <div
                key={item.label}
                style={{
                  width: `${Math.max(4, (item.value / total) * 100)}%`,
                  backgroundColor: item.color,
                  borderRadius: 'var(--radius-full)',
                  transition: 'width 0.3s ease',
                }}
              />
            ))}
      </div>

      {/* Compact legend pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {items.map((item) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
            return (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem' }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: item.color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{item.label}</span>
                <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>
                  {item.value}{total > 0 ? ` (${pct}%)` : ''}
                </span>
              </div>
            );
          })}
        </div>

        {action && (
          <Link
            to={action.to}
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: 'var(--accent)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {action.label} <ArrowRight size={12} />
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Circular radial progress & KPI summary widget.
 */
export function GoalMeterWidget({
  title,
  centerValue,
  centerLabel,
  progressPct = 0,
  tone = 'var(--accent)',
  metrics = [],
  action,
}) {
  const clampedPct = Math.max(0, Math.min(100, Number(progressPct) || 0));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedPct / 100) * circumference;

  return (
    <div
      className="card"
      style={{
        padding: '18px 20px',
        borderRadius: 'var(--radius-xl)',
        backgroundColor: 'var(--md-surface-container-low)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 200px' }}>
        <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0 }}>
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="var(--bg-surface-muted)"
              strokeWidth="6"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke={tone}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 32 32)"
              style={{ transition: 'stroke-dashoffset 0.35s ease' }}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1.05,
            }}
          >
            <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {centerValue}
            </span>
            {centerLabel && (
              <span style={{ fontSize: '0.5625rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {centerLabel}
              </span>
            )}
          </div>
        </div>

        <div style={{ minWidth: 0 }}>
          <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: '0 0 6px', color: 'var(--text-primary)' }}>
            {title}
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {metrics.map((m) => (
              <div
                key={m.label}
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-full)',
                  padding: '3px 10px',
                  fontWeight: 600,
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>{m.label}: </span>
                <strong style={{ color: 'var(--text-primary)' }}>{m.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {action && (
        <Link to={action.to} className="btn btn-secondary btn-sm" style={{ flexShrink: 0 }}>
          {action.label} <ArrowRight size={13} />
        </Link>
      )}
    </div>
  );
}

/**
 * Active Medications Widget for Patient Dashboard with 1-click AI explanation.
 */
export function ActiveMedicationsWidget({ title, prescription, emptyLabel, actionLabel }) {
  const meds = parseMedications(prescription?.medications);

  return (
    <div
      className="card"
      style={{
        padding: '18px 20px',
        borderRadius: 'var(--radius-xl)',
        backgroundColor: 'var(--md-surface-container-low)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Pill size={16} color="var(--color-blue)" /> {title}
        </h3>
        {prescription?.id && (
          <Link
            to={`/patient/ai-assistant?tab=prescription&rxId=${encodeURIComponent(prescription.id)}`}
            className="btn btn-primary btn-sm"
            style={{ fontSize: '0.75rem' }}
          >
            <Sparkles size={13} /> {actionLabel}
          </Link>
        )}
      </div>

      {meds.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {meds.slice(0, 4).map((m, idx) => (
            <div
              key={`${m.name}-${idx}`}
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.8125rem',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>{m.name}</strong>
              {m.dosage && <Badge variant="sky">{m.dosage}</Badge>}
              {m.frequency && (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>
                  {m.frequency}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted" style={{ fontSize: '0.8125rem', margin: 0 }}>
          {emptyLabel}
        </p>
      )}
    </div>
  );
}
