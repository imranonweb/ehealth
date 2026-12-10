import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BedDouble, Pill, Plus, Users, Eye, AlertCircle, Activity, ArrowRight, Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { hospitalService } from '../../services/hospitalService';
import { formatDate, formatPatientId, getInitials, stringToColor } from '../../lib/utils';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { StatCard } from '../../components/ui/StatCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { QuickActionCard } from '../../components/ui/QuickActionCard';
import { QuickPatientLookup } from '../../components/dashboard/QuickPatientLookup';
import { BreakdownWidget, GoalMeterWidget } from '../../components/dashboard/DashboardWidgets';
import { Badge } from '../../components/ui/shadcn/Badge';

export function HospitalDashboard() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [visits, setVisits] = useState([]);
  const [stats, setStats] = useState({ totalVisits: 0, totalPrescriptions: 0, thisMonth: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [visitRes, statRes] = await Promise.all([
          hospitalService.getVisits({ perPage: 6 }),
          hospitalService.getDashboardStats(),
        ]);
        setVisits(visitRes.visits || []);
        setStats(statRes);
      } catch (err) {
        console.error('Hospital dashboard load failed:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const hospitalName = profile?.full_name || 'Hospital Center';
  const activeCaseCount = visits.filter((v) => !v.discharge_date).length;
  const completedCaseCount = Math.max(0, visits.length - activeCaseCount);
  const emergencyCount = visits.filter((v) => v.visit_type === 'emergency').length;
  const inpatientCount = visits.filter((v) => v.visit_type === 'inpatient' || v.visit_type === 'admission').length;
  const outpatientCount = Math.max(0, visits.length - emergencyCount - inpatientCount);
  const activeRatioPct = visits.length > 0 ? Math.round((activeCaseCount / visits.length) * 100) : 0;

  const handleViewDetail = (v) => {
    setSelectedRecord({
      record_type: 'hospital_visit',
      record_reference_id: v.id,
    });
    setDrawerOpen(true);
  };

  return (
    <div className="dashboard-container">
      <PageHeader
        badge={(
          <Badge variant="emerald">
            <Building2 size={13} style={{ marginRight: 5 }} />
            {t('hospDash.badge')}
          </Badge>
        )}
        title={hospitalName}
      />

      {/* Quick Patient Central Index Lookup */}
      <QuickPatientLookup
        targetPath="/hospital/patients"
        placeholder={t('hospDash.lookupPlaceholder')}
        buttonLabel={t('hospDash.lookupBtn')}
      />

      {/* Quick Actions — 3 compact workflows */}
      <div className="grid-3" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
        <QuickActionCard
          to="/hospital/visits/new"
          icon={Plus}
          label={t('hospDash.quickVisit')}
          color="var(--color-blue)"
        />
        <QuickActionCard
          to="/hospital/prescriptions/new"
          icon={Pill}
          label={t('hospDash.quickRx')}
          color="var(--color-purple)"
        />
        <QuickActionCard
          to="/hospital/patients"
          icon={Users}
          label={t('hospDash.quickPatients')}
          color="var(--color-teal)"
        />
      </div>

      {/* Stats Ribbon */}
      <div className="grid-3" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
        <StatCard
          icon={BedDouble}
          label={t('hospDash.statTotal')}
          value={loading ? '…' : stats.totalVisits}
          tone="teal"
          to="/hospital/visits"
        />
        <StatCard
          icon={Activity}
          label={t('hospDash.statMonth')}
          value={loading ? '…' : stats.thisMonth}
          tone="purple"
        />
        <StatCard
          icon={Pill}
          label={t('hospDash.statRx')}
          value={loading ? '…' : stats.totalPrescriptions}
          tone="blue"
          to="/hospital/prescriptions/new"
        />
      </div>

      {/* Hospital Operations Widgets */}
      <div className="grid-2" style={{ gap: 'var(--sp-4)', marginBottom: 'var(--sp-5)' }}>
        <BreakdownWidget
          title={t('widgets.hospEncounterMixTitle')}
          badge={`${visits.length} ${t('hospDash.encountersBadge')}`}
          items={[
            { label: t('widgets.inpatientLabel'), value: inpatientCount, color: 'var(--color-blue)' },
            { label: t('widgets.emergencyLabel'), value: emergencyCount, color: 'var(--color-danger)' },
            { label: t('widgets.outpatientLabel'), value: outpatientCount, color: 'var(--color-teal)' },
          ]}
          action={{ to: '/hospital/visits', label: t('hospDash.viewAll') }}
        />
        <GoalMeterWidget
          title={t('widgets.hospLoadTitle')}
          centerValue={`${activeRatioPct}%`}
          centerLabel={t('widgets.activeLabel')}
          progressPct={activeRatioPct}
          tone="var(--color-warning)"
          metrics={[
            { label: t('widgets.activeLabel'), value: activeCaseCount },
            { label: t('widgets.completedLabel'), value: completedCaseCount },
          ]}
          action={{ to: '/hospital/visits/new', label: t('hospDash.quickVisit') }}
        />
      </div>

      {/* Recent Admissions & Encounters */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 className="card-title" style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              {t('hospDash.recentTitle')}
            </h2>
            {visits.length > 0 && (
              <span className="badge badge-primary" style={{ fontSize: '0.75rem', padding: '2px 10px' }}>
                {visits.length} {t('hospDash.encountersBadge')}
              </span>
            )}
            {activeCaseCount > 0 && (
              <Badge variant="amber">
                {activeCaseCount} {t('hospDash.activeCases')}
              </Badge>
            )}
          </div>
          <Link to="/hospital/visits" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {t('hospDash.viewAll')} <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: 'var(--sp-8) var(--sp-6)' }}>
            <SkeletonTable rows={4} cols={6} />
          </div>
        ) : visits.length === 0 ? (
          <div style={{ padding: 'var(--sp-10) var(--sp-6)' }}>
            <EmptyState
              icon={BedDouble}
              title={t('hospDash.emptyTitle')}
              description={t('hospDash.emptyDesc')}
              actionLabel={t('hospDash.emptyAction')}
              action={() => navigate('/hospital/visits/new')}
            />
          </div>
        ) : (
          <div className="table-container card-table-wrap">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead className="table-header">
                <tr>
                  <th className="table-head" style={{ padding: '14px 24px' }}>{t('hospDash.colPatient')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('hospDash.colType')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('hospDash.colDept')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('hospDash.colDates')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('hospDash.colDiagnosis')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('hospDash.colStatus')}</th>
                  <th className="table-head" style={{ textAlign: 'right', padding: '14px 24px' }}>{t('hospDash.colAction')}</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {visits.map((v) => {
                  const isOpen = !v.discharge_date;
                  const patientName = v.patient?.full_name || 'Patient';
                  const initials = getInitials(patientName);
                  const isEmergency = v.visit_type === 'emergency';
                  const isInpatient = v.visit_type === 'inpatient' || v.visit_type === 'admission';

                  return (
                    <tr key={v.id} className="table-row" style={{ transition: 'background-color 0.15s ease' }}>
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
                            letterSpacing: '0.02em',
                          }}>
                            {initials}
                          </div>
                          <div>
                            <Link
                              to={`/hospital/patients/${v.patient_id}`}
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
                              marginTop: 3,
                            }}>
                              {formatPatientId(v.patient_identifier || v.patient_id)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 'var(--radius-full)', backgroundColor: isEmergency ? 'var(--color-danger-bg)' : isInpatient ? 'var(--color-blue-bg)' : 'var(--color-teal-bg)', color: isEmergency ? 'var(--color-danger)' : isInpatient ? 'var(--color-blue)' : 'var(--color-teal)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'capitalize' }}>
                          {isEmergency ? <AlertCircle size={13} /> : isInpatient ? <BedDouble size={13} /> : <Activity size={13} />}
                          <span>{v.visit_type?.replace('_', ' ') || 'General Visit'}</span>
                        </div>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.875rem' }}>
                          {v.department || 'General Medicine'}
                        </div>
                        {v.doctor?.full_name && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            {v.doctor.full_name}
                          </div>
                        )}
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                          {t('hospDash.admitted')}: <span style={{ fontWeight: 600 }}>{formatDate(v.admission_date)}</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {v.discharge_date
                            ? `${t('hospDash.discharged')}: ${formatDate(v.discharge_date)}`
                            : t('hospDash.currentlyAdmitted')}
                        </div>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                          fontSize: '0.875rem',
                          maxWidth: 260,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}>
                          {v.diagnosis_summary || v.reason || 'Routine Encounter'}
                        </div>
                        {v.notes && (
                          <div style={{
                            fontSize: '0.75rem',
                            color: 'var(--text-muted)',
                            maxWidth: 260,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginTop: 2,
                          }}>
                            {v.notes}
                          </div>
                        )}
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '3px 9px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          backgroundColor: isOpen ? 'var(--color-warning-bg)' : 'var(--color-success-bg)',
                          color: isOpen ? 'var(--color-warning)' : 'var(--color-success)',
                        }}>
                          <span style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            backgroundColor: isOpen ? 'var(--color-warning)' : 'var(--color-success)',
                          }} />
                          {isOpen ? t('hospDash.statusActive') : t('hospDash.statusCompleted')}
                        </div>
                      </td>

                      <td className="table-cell" style={{ textAlign: 'right', padding: '18px 24px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewDetail(v)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                        >
                          <Eye size={14} /> {t('hospDash.viewBtn')}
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
