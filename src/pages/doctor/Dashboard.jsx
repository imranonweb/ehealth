import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users, Pill, Plus, Search, FileText, ArrowRight,
  AlertCircle, RefreshCw, Eye, Building2, FlaskConical, Stethoscope,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { doctorService } from '../../services/doctorService';
import { formatDate, getInitials, formatPatientId, stringToColor } from '../../lib/utils';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { StatCard } from '../../components/ui/StatCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { QuickActionCard } from '../../components/ui/QuickActionCard';
import { QuickPatientLookup } from '../../components/dashboard/QuickPatientLookup';
import { BreakdownWidget, GoalMeterWidget } from '../../components/dashboard/DashboardWidgets';
import { Badge } from '../../components/ui/shadcn/Badge';
import './DoctorDashboard.css';

export function DoctorDashboard() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState({
    patientCount: 0,
    prescriptionCount: 0,
    reportCount: 0,
    visitCount: 0,
    recentActivity: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const profileId = profile?.id;

  const loadDashboard = useCallback(async () => {
    if (!profileId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await doctorService.getDashboardData(profileId);
      setData(res);
    } catch (err) {
      console.error('Doctor dashboard load failed:', err);
      setError(t('doctorDash.errorMsg'));
    } finally {
      setLoading(false);
    }
  }, [profileId, t]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadDashboard();
    });
  }, [loadDashboard]);

  const doctorName = profile?.full_name?.replace(/^(Dr\.\s*|Dr\s+)/i, '') || 'Practitioner';
  const specialization = profile?.doctor_profile?.specialization || 'Clinical Specialist';

  const getLocalizedGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('patient.greetMorning');
    if (hour < 17) return t('patient.greetAfternoon');
    return t('patient.greetEvening');
  };

  const handleOpenDetail = (record) => {
    setSelectedRecord(record);
    setDrawerOpen(true);
  };

  return (
    <div className="dashboard-container doctor-dashboard">
      <PageHeader
        badge={(
          <Badge variant="emerald">
            <Stethoscope size={13} style={{ marginRight: 5 }} />
            {t('doctorDash.badge')} · {specialization}
          </Badge>
        )}
        title={`${getLocalizedGreeting()}, Dr. ${doctorName}`}
      />

      {/* Fast Patient Health ID / Name Lookup */}
      <QuickPatientLookup
        targetPath="/doctor/patients"
        placeholder={t('doctorDash.lookupPlaceholder')}
        buttonLabel={t('doctorDash.lookupBtn')}
      />

      {/* Quick Actions — 3 compact clinical workflows */}
      <div className="grid-3" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
        <QuickActionCard
          to="/doctor/prescriptions/new"
          icon={Plus}
          label={t('doctorDash.quickNewRx')}
          color="var(--color-blue)"
        />
        <QuickActionCard
          to="/doctor/patients"
          icon={Search}
          label={t('doctorDash.quickFindPatient')}
          color="var(--color-teal)"
        />
        <QuickActionCard
          to="/doctor/prescriptions"
          icon={Pill}
          label={t('doctorDash.quickIssuedRx')}
          color="var(--color-purple)"
        />
      </div>

      {/* Error state */}
      {error && (
        <div
          className="card"
          style={{
            padding: 'var(--sp-4)',
            marginBottom: 'var(--sp-6)',
            backgroundColor: 'var(--color-danger-bg)',
            borderColor: 'var(--color-danger)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--color-danger)' }}>
            <AlertCircle size={18} />
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{error}</span>
          </div>
          <button type="button" onClick={loadDashboard} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} /> {t('doctorDash.retryBtn')}
          </button>
        </div>
      )}

      {/* Overview Stat Cards */}
      <div className="grid-4" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
        <StatCard
          icon={Users}
          label={t('doctorDash.statPatients')}
          value={loading ? '…' : data.patientCount}
          tone="teal"
          to="/doctor/patients"
        />
        <StatCard
          icon={Pill}
          label={t('doctorDash.statRx')}
          value={loading ? '…' : data.prescriptionCount}
          tone="blue"
          to="/doctor/prescriptions"
        />
        <StatCard
          icon={FlaskConical}
          label={t('doctorDash.statReports')}
          value={loading ? '…' : data.reportCount}
          tone="purple"
          to="/doctor/reports"
        />
        <StatCard
          icon={Building2}
          label={t('doctorDash.statHospital')}
          value={loading ? '…' : data.visitCount}
          tone="teal"
        />
      </div>

      {/* Doctor Operational Widgets */}
      <div className="grid-2" style={{ gap: 'var(--sp-4)', marginBottom: 'var(--sp-5)' }}>
        <BreakdownWidget
          title={t('widgets.rxMixTitle')}
          badge={`${(data.prescriptionCount || 0) + (data.reportCount || 0) + (data.visitCount || 0)} ${t('widgets.recordsTotal')}`}
          items={[
            { label: t('doctorDash.typeRx'), value: data.prescriptionCount || 0, color: 'var(--color-blue)' },
            { label: t('doctorDash.typeLab'), value: data.reportCount || 0, color: 'var(--color-purple)' },
            { label: t('doctorDash.typeVisit'), value: data.visitCount || 0, color: 'var(--color-teal)' },
          ]}
          action={{ to: '/doctor/prescriptions', label: t('doctorDash.quickIssuedRx') }}
        />
        <GoalMeterWidget
          title={t('widgets.careCoverageTitle')}
          centerValue={loading ? '…' : data.patientCount}
          centerLabel={t('doctorDash.colPatient')}
          progressPct={data.patientCount > 0 ? Math.min(100, Math.round(((data.prescriptionCount || 0) / Math.max(1, data.patientCount)) * 35)) : 0}
          tone="var(--color-teal)"
          metrics={[
            { label: t('doctorDash.statPatients'), value: data.patientCount },
            { label: t('doctorDash.statRx'), value: data.prescriptionCount },
          ]}
          action={{ to: '/doctor/patients', label: t('doctorDash.viewAllPatients') }}
        />
      </div>

      {/* Recent Patient Activity */}
      <div className="card" style={{ boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-surface)',
          flexWrap: 'wrap',
          gap: 12,
        }}>
          <h2 className="card-title" style={{ fontSize: '1.0625rem', fontWeight: 700, margin: 0 }}>
            {t('doctorDash.recentTitle')}
          </h2>
          <Link to="/doctor/patients" className="btn btn-secondary btn-sm">
            {t('doctorDash.viewAllPatients')} <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: 'var(--sp-6)' }}>
            <SkeletonTable rows={4} cols={5} />
          </div>
        ) : data.recentActivity.length === 0 ? (
          <div style={{ padding: 'var(--sp-8) var(--sp-6)' }}>
            <EmptyState
              icon={FileText}
              title={t('doctorDash.emptyTitle')}
              description={t('doctorDash.emptyDesc')}
              actionLabel={t('doctorDash.emptyAction')}
              action={() => navigate('/doctor/patients')}
            />
          </div>
        ) : (
          <div className="table-container card-table-wrap">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead className="table-header">
                <tr>
                  <th className="table-head" style={{ padding: '14px 24px' }}>{t('doctorDash.colPatient')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('doctorDash.colType')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('doctorDash.colSummary')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('doctorDash.colContext')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('doctorDash.colDate')}</th>
                  <th className="table-head" style={{ textAlign: 'right', padding: '14px 24px' }}>{t('doctorDash.colActions')}</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {data.recentActivity.map((rec) => {
                  const isPresc = rec.record_type === 'prescription';
                  const isDiag = rec.record_type === 'diagnostic_report';

                  const badgeClass = isPresc ? 'badge-blue' : isDiag ? 'badge-purple' : 'badge-primary';
                  const typeLabel = isPresc
                    ? t('doctorDash.typeRx')
                    : isDiag
                      ? t('doctorDash.typeLab')
                      : t('doctorDash.typeVisit');
                  const TypeIcon = isPresc ? Pill : isDiag ? FlaskConical : Building2;
                  const providerContext = rec.organization_name || rec.provider_name || specialization;
                  const patientName = rec.patient?.full_name || 'Authorized Patient';
                  const initials = getInitials(patientName);
                  const displayId = formatPatientId(rec.patient_identifier || rec.patient_id);

                  return (
                    <tr key={rec.id} className="table-row" style={{ transition: 'background-color 0.15s ease' }}>
                      <td className="table-cell" style={{ padding: '18px 24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 38,
                            height: 38,
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: stringToColor(patientName),
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.8125rem',
                            flexShrink: 0,
                          }}>
                            {initials}
                          </div>
                          <div>
                            <Link
                              to={`/doctor/patients/${rec.patient_id}`}
                              style={{
                                fontWeight: 700,
                                color: 'var(--text-primary)',
                                textDecoration: 'none',
                                display: 'block',
                                fontSize: '0.9375rem',
                              }}
                            >
                              {patientName}
                            </Link>
                            <span style={{
                              fontSize: '0.6875rem',
                              color: 'var(--text-muted)',
                              fontFamily: 'monospace',
                              backgroundColor: 'var(--bg-surface-muted)',
                              padding: '1px 6px',
                              borderRadius: 'var(--radius-xs)',
                              display: 'inline-block',
                              marginTop: 2,
                            }}>
                              {displayId}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <span className={`badge ${badgeClass}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <TypeIcon size={12} />
                          {typeLabel}
                        </span>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9375rem' }}>
                          {rec.title}
                        </div>
                        {rec.summary && (
                          <div style={{
                            fontSize: '0.75rem',
                            color: 'var(--text-muted)',
                            maxWidth: 300,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginTop: 2,
                          }}>
                            {rec.summary}
                          </div>
                        )}
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px', color: 'var(--text-secondary)' }}>
                        {providerContext}
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px', whiteSpace: 'nowrap', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                        {formatDate(rec.record_date)}
                      </td>

                      <td className="table-cell" style={{ textAlign: 'right', padding: '18px 24px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenDetail(rec)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                        >
                          <Eye size={14} /> {t('doctorDash.viewBtn')}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RecordDetailDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        record={selectedRecord}
      />
    </div>
  );
}
