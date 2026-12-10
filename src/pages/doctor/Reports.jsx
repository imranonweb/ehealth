import { useState, useEffect, useMemo } from 'react';
import { FlaskConical, Search, ChevronRight, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDate, formatPatientId, getInitials, stringToColor, normalizePatientProfile } from '../../lib/utils';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';

const PER_PAGE = 20;

export function DoctorReports() {
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadReports() {
      setLoading(true);
      setError(null);
      try {
        const { data, error: qErr, count } = await supabase
          .from('diagnostic_reports')
          .select(`
            *,
            patient:patient_id(id, full_name, email, patient_profiles(patient_identifier)),
            diagnostics_org:diagnostics_organization_id(id, name)
          `, { count: 'exact' })
          .order('report_date', { ascending: false })
          .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);

        if (qErr) throw qErr;
        if (active) {
          setReports((data || []).map((r) => ({
            ...r,
            patient_identifier: normalizePatientProfile(r.patient).patient_identifier,
          })));
          setTotal(count || 0);
        }
      } catch (err) {
        console.error('Error fetching reports for doctor:', err);
        if (active) setError(err?.message || 'Unable to load diagnostic reports.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReports();
    return () => {
      active = false;
    };
  }, [page]);

  const filtered = useMemo(() => {
    if (!search.trim()) return reports;
    const q = search.toLowerCase();
    return reports.filter((r) =>
      r.test_name?.toLowerCase().includes(q) ||
      r.test_category?.toLowerCase().includes(q) ||
      r.patient?.full_name?.toLowerCase().includes(q) ||
      r.patient_identifier?.toLowerCase().includes(q) ||
      r.diagnostics_org?.name?.toLowerCase().includes(q)
    );
  }, [reports, search]);

  const handleOpenDetail = (rep) => {
    setSelectedRecord({
      record_type: 'diagnostic_report',
      record_reference_id: rep.id,
    });
    setDrawerOpen(true);
  };

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Diagnostic Reports &amp; Lab Findings</h1>
          <p className="page-sub">
            Review lab investigations, pathology summaries, and radiology reports for authorized patients.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: 'var(--sp-4)', marginBottom: 'var(--sp-5)' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={16} className="input-icon" />
          <input
            type="text"
            className="input has-icon"
            aria-label="Filter diagnostic reports"
            placeholder="Filter by test name, category, patient, or Health ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-default)' }}>
        {loading ? (
          <div style={{ padding: 'var(--sp-8) var(--sp-6)' }}>
            <SkeletonTable rows={4} cols={5} />
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--sp-8)', textAlign: 'center' }}>
            <AlertCircle size={32} color="var(--color-danger)" style={{ margin: '0 auto 10px' }} />
            <p className="text-danger">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 'var(--sp-10) var(--sp-6)' }}>
            <EmptyState
              icon={FlaskConical}
              title={search ? 'No Matching Lab Reports' : 'No Lab Reports Available'}
              description={search ? 'Try searching with another test name or patient name.' : 'Diagnostic test results uploaded for your authorized patients will appear here.'}
            />
          </div>
        ) : (
          <>
            <div className="table-container card-table-wrap">
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead className="table-header">
                  <tr>
                    <th className="table-head" style={{ padding: '14px 24px' }}>Patient</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Test / Panel</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Category</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Date Issued</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Testing Facility</th>
                    <th className="table-head" style={{ textAlign: 'right', padding: '14px 24px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody className="table-body">
                  {filtered.map((r) => {
                    const patientName = r.patient?.full_name || 'Patient';
                    const initials = getInitials(patientName);

                    return (
                      <tr key={r.id} className="table-row">
                        <td className="table-cell" style={{ padding: '18px 24px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div
                              style={{
                                width: 36,
                                height: 36,
                                borderRadius: 'var(--radius-md)',
                                backgroundColor: stringToColor(patientName),
                                color: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 700,
                                fontSize: '0.8125rem',
                                flexShrink: 0,
                              }}
                            >
                              {initials}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9375rem' }}>
                                {patientName}
                              </div>
                              <span
                                style={{
                                  fontSize: '0.6875rem',
                                  color: 'var(--text-muted)',
                                  fontFamily: 'monospace',
                                  backgroundColor: 'var(--bg-surface-muted)',
                                  padding: '1px 6px',
                                  borderRadius: 'var(--radius-xs)',
                                  display: 'inline-block',
                                  marginTop: 2,
                                }}
                              >
                                {formatPatientId(r.patient_identifier || r.patient_id)}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px' }}>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '0.9375rem' }}>{r.test_name}</strong>
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px' }}>
                          <span className="badge badge-purple" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <FlaskConical size={12} />
                            {r.test_category || 'General Lab'}
                          </span>
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px', whiteSpace: 'nowrap', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                          {formatDate(r.report_date)}
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px', color: 'var(--text-secondary)' }}>
                          {r.diagnostics_org?.name || 'Authorized Diagnostic Center'}
                        </td>
                        <td className="table-cell" style={{ textAlign: 'right', padding: '18px 24px' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenDetail(r)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                          >
                            View Report <ChevronRight size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '0 24px 16px' }}>
              <Pagination page={page} perPage={PER_PAGE} total={total} onPageChange={setPage} />
            </div>
          </>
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
