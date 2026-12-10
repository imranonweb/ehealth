import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FlaskConical, Upload, Users, Eye, ArrowRight, CheckCircle2, Clock, FileCheck2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { diagnosticsService } from '../../services/diagnosticsService';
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

export function DiagnosticsDashboard() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({ totalReports: 0, todayReports: 0, thisMonth: 0, pendingRequests: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [repRes, statRes] = await Promise.all([
          diagnosticsService.getOrgReports({ perPage: 6 }),
          diagnosticsService.getDashboardStats(),
        ]);
        setReports(repRes.reports || []);
        setStats(statRes);
      } catch (err) {
        console.error('Diagnostics dashboard error:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const orgName = profile?.full_name || 'Diagnostic Center';

  const categoryCounts = reports.reduce((acc, rep) => {
    const key = rep.test_category || 'General Lab';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const categoryPalette = ['var(--color-purple)', 'var(--color-blue)', 'var(--color-teal)', 'var(--color-warning)'];
  const categoryItems = Object.entries(categoryCounts)
    .slice(0, 4)
    .map(([label, value], idx) => ({
      label,
      value,
      color: categoryPalette[idx % categoryPalette.length],
    }));
  const monthlySharePct = stats.totalReports > 0
    ? Math.round((stats.thisMonth / stats.totalReports) * 100)
    : 0;

  const handleViewDetail = (r) => {
    setSelectedRecord({
      record_type: 'diagnostic_report',
      record_reference_id: r.id,
    });
    setDrawerOpen(true);
  };

  return (
    <div className="dashboard-container">
      <PageHeader
        badge={(
          <Badge variant="sky">
            <FlaskConical size={13} style={{ marginRight: 5 }} />
            {t('diagDash.badge')}
          </Badge>
        )}
        title={orgName}
      />

      {/* Quick Patient Health ID Lookup */}
      <QuickPatientLookup
        targetPath="/diagnostics/patients"
        placeholder={t('diagDash.lookupPlaceholder')}
        buttonLabel={t('diagDash.lookupBtn')}
      />

      {/* Quick Actions — 3 compact workflows */}
      <div className="grid-3" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
        <QuickActionCard
          to="/diagnostics/reports/new"
          icon={Upload}
          label={t('diagDash.quickUpload')}
          color="var(--color-purple)"
        />
        <QuickActionCard
          to="/diagnostics/patients"
          icon={Users}
          label={t('diagDash.quickPatientIndex')}
          color="var(--color-blue)"
        />
        <QuickActionCard
          to="/diagnostics/reports"
          icon={FileCheck2}
          label={t('diagDash.quickAllReports')}
          color="var(--color-teal)"
        />
      </div>

      {/* 4-Metric Stats Ribbon */}
      <div className="grid-4" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
        <StatCard
          icon={FlaskConical}
          label={t('diagDash.statTotal')}
          value={loading ? '…' : stats.totalReports}
          tone="purple"
          to="/diagnostics/reports"
        />
        <StatCard
          icon={CheckCircle2}
          label={t('diagDash.statToday')}
          value={loading ? '…' : stats.todayReports}
          tone="teal"
        />
        <StatCard
          icon={FileCheck2}
          label={t('diagDash.statMonth')}
          value={loading ? '…' : stats.thisMonth}
          tone="blue"
        />
        <StatCard
          icon={Clock}
          label={t('diagDash.statPending')}
          value={loading ? '…' : stats.pendingRequests}
          tone="teal"
          to="/diagnostics/patients"
        />
      </div>

      {/* Diagnostics Operational Widgets */}
      <div className="grid-2" style={{ gap: 'var(--sp-4)', marginBottom: 'var(--sp-5)' }}>
        <GoalMeterWidget
          title={t('widgets.labThroughputTitle')}
          centerValue={`${monthlySharePct}%`}
          centerLabel={t('widgets.monthLabel')}
          progressPct={monthlySharePct}
          tone="var(--color-purple)"
          metrics={[
            { label: t('widgets.todayLabel'), value: stats.todayReports },
            { label: t('widgets.monthLabel'), value: stats.thisMonth },
            { label: t('widgets.pendingLabel'), value: stats.pendingRequests },
          ]}
          action={{ to: '/diagnostics/patients', label: t('diagDash.quickPatientIndex') }}
        />
        <BreakdownWidget
          title={t('widgets.labCategoriesTitle')}
          badge={`${reports.length} ${t('diagDash.reportsBadge')}`}
          items={categoryItems}
          action={{ to: '/diagnostics/reports', label: t('diagDash.viewAll') }}
        />
      </div>

      {/* Recent Diagnostic Reports */}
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
              {t('diagDash.recentTitle')}
            </h2>
            {reports.length > 0 && (
              <span className="badge badge-purple" style={{ fontSize: '0.75rem', padding: '2px 10px' }}>
                {reports.length} {t('diagDash.reportsBadge')}
              </span>
            )}
          </div>
          <Link to="/diagnostics/reports" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {t('diagDash.viewAll')} <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: 'var(--sp-8) var(--sp-6)' }}>
            <SkeletonTable rows={4} cols={5} />
          </div>
        ) : reports.length === 0 ? (
          <div style={{ padding: 'var(--sp-10) var(--sp-6)' }}>
            <EmptyState
              icon={FlaskConical}
              title={t('diagDash.emptyTitle')}
              description={t('diagDash.emptyDesc')}
              actionLabel={t('diagDash.emptyAction')}
              action={() => navigate('/diagnostics/reports/new')}
            />
          </div>
        ) : (
          <div className="table-container card-table-wrap">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead className="table-header">
                <tr>
                  <th className="table-head" style={{ padding: '14px 24px' }}>{t('diagDash.colPatient')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('diagDash.colTest')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('diagDash.colCategory')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('diagDash.colDate')}</th>
                  <th className="table-head" style={{ padding: '14px 20px' }}>{t('diagDash.colStatus')}</th>
                  <th className="table-head" style={{ textAlign: 'right', padding: '14px 24px' }}>{t('diagDash.colAction')}</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {reports.map((r) => {
                  const patientName = r.patient?.full_name || 'Patient';
                  const initials = getInitials(patientName);

                  return (
                    <tr key={r.id} className="table-row" style={{ transition: 'background-color 0.15s ease' }}>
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
                              to={`/diagnostics/reports/new?patientId=${encodeURIComponent(r.patient_id)}`}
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
                              {formatPatientId(r.patient_identifier || r.patient_id)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9375rem' }}>
                          {r.test_name}
                        </div>
                        {r.lab_name && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            {r.lab_name}
                          </div>
                        )}
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--color-purple-bg)',
                          color: 'var(--color-purple)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                        }}>
                          <FlaskConical size={13} />
                          <span>{r.test_category || 'General Lab'}</span>
                        </div>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                          {formatDate(r.report_date)}
                        </div>
                      </td>

                      <td className="table-cell" style={{ padding: '18px 20px' }}>
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 9px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          backgroundColor: 'var(--color-success-bg)',
                          color: 'var(--color-success)',
                        }}>
                          <CheckCircle2 size={12} />
                          <span>{t('diagDash.statusUploaded')}</span>
                        </div>
                      </td>

                      <td className="table-cell" style={{ textAlign: 'right', padding: '18px 24px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewDetail(r)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                        >
                          <Eye size={14} /> {t('diagDash.viewBtn')}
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
