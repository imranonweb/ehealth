import { AlertCircle, Pill, FlaskConical, Building2, ChevronRight } from 'lucide-react';
import { formatDate } from '../../lib/utils';
import { EmptyState } from '../ui/EmptyState';
import { SkeletonTimeline } from '../ui/Skeleton';

const typeConfig = {
  prescription: {
    icon: Pill,
    color: 'var(--color-blue)',
    bg: 'var(--color-blue-bg)',
    label: 'Prescription',
  },
  diagnostic_report: {
    icon: FlaskConical,
    color: 'var(--color-purple)',
    bg: 'var(--color-purple-bg)',
    label: 'Diagnostic Report',
  },
  hospital_visit: {
    icon: Building2,
    color: 'var(--color-teal)',
    bg: 'var(--color-teal-bg)',
    label: 'Hospital Visit',
  },
};

export function MedicalTimeline({ records, loading, error, onViewDetail, emptyMessage }) {
  if (loading) return <SkeletonTimeline count={4} />;

  if (error) {
    return (
      <div className="card" style={{ padding: 'var(--sp-8)', textAlign: 'center' }}>
        <p className="timeline-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          {error}
        </p>
      </div>
    );
  }

  if (!records || records.length === 0) {
    return (
      <EmptyState
        icon={Pill}
        title="No medical records yet"
        description={emptyMessage || 'Your medical history will appear here as healthcare providers add records.'}
      />
    );
  }

  const handleCardKeyDown = (e, record) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onViewDetail?.(record);
    }
  };

  return (
    <div className="medical-timeline">
      {records.map((record, index) => {
        const config = typeConfig[record.record_type] || typeConfig.prescription;
        const Icon = config.icon;

        return (
          <div key={record.id || index} className="timeline-item">
            <div className="timeline-connector">
              <div className="timeline-dot" style={{ background: config.bg, color: config.color }}>
                <Icon size={16} aria-hidden="true" />
              </div>
              {index < records.length - 1 && <div className="timeline-line" />}
            </div>

            <div
              className="timeline-content"
              role="button"
              tabIndex={0}
              onClick={() => onViewDetail?.(record)}
              onKeyDown={(e) => handleCardKeyDown(e, record)}
              aria-label={`View full ${config.label.toLowerCase()} details for ${record.title}`}
              style={{ cursor: 'pointer' }}
            >
              <div className="timeline-meta">
                <span className="timeline-date">{formatDate(record.record_date)}</span>
                <span className="timeline-type-badge" style={{ background: config.bg, color: config.color }}>
                  {config.label}
                </span>
              </div>
              <h4 className="timeline-title">{record.title}</h4>
              {(record.provider_name || record.organization_name) && (
                <p className="timeline-provider">
                  {record.provider_name}
                  {record.provider_name && record.organization_name && ' · '}
                  {record.organization_name}
                </p>
              )}
              {record.summary && (
                <p className="timeline-summary">{record.summary}</p>
              )}
              <span className="timeline-action" aria-hidden="true">
                View full details <ChevronRight size={14} aria-hidden="true" />
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
