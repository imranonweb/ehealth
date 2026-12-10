import { useState, useEffect } from 'react';
import { FlaskConical, Calendar, ChevronRight, Search, Eye, RefreshCw } from 'lucide-react';
import { usePatientReports } from '../../hooks/useMedicalRecords';
import { formatDate } from '../../lib/utils';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { PdfViewerModal } from '../../components/common/PdfViewerModal';
import { SkeletonTimeline } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';

const PER_PAGE = 20;

export function PatientDiagnosticReports() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { reports, total, loading, error, refresh } = usePatientReports({
    page,
    perPage: PER_PAGE,
    search: debouncedSearch,
  });

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [viewerPath, setViewerPath] = useState(null);
  const [viewerTitle, setViewerTitle] = useState('');

  const handleOpenDetail = (rep) => {
    setSelectedRecord({
      record_type: 'diagnostic_report',
      record_reference_id: rep.id,
    });
    setDrawerOpen(true);
  };

  const handleViewDoc = (e, rep) => {
    e.stopPropagation();
    if (rep.document_path) {
      setViewerPath(rep.document_path);
      setViewerTitle(`Diagnostic Report — ${rep.test_name}`);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Diagnostic Reports</h1>
          <p className="page-sub">
            Laboratory test findings, pathology summaries, and imaging results.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={refresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      <div className="card" style={{ padding: 'var(--sp-4)', marginBottom: 'var(--sp-6)' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={16} className="input-icon" />
          <input
            type="text"
            className="input has-icon"
            aria-label="Search diagnostic reports"
            placeholder="Search test name or clinical findings…"
            value={searchInput}
            onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {loading ? (
        <SkeletonTimeline count={3} />
      ) : error ? (
        <div className="card" style={{ padding: 'var(--sp-8)', textAlign: 'center' }}>
          <p className="text-danger">{error}</p>
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title={debouncedSearch ? 'No Reports Match Search' : 'No Diagnostic Reports Found'}
          description={debouncedSearch ? 'Try searching for a different test name or finding.' : 'Test reports and lab findings uploaded by authorized diagnostics centers will appear here.'}
        />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            {reports.map((r) => (
              <div
                key={r.id}
                role="button"
                tabIndex={0}
                className="card card-hover"
                style={{ padding: 'var(--sp-5)', cursor: 'pointer' }}
                onClick={() => handleOpenDetail(r)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenDetail(r);
                  }
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 'var(--radius-md)', background: 'var(--color-purple-bg)', color: 'var(--color-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FlaskConical size={20} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                        {r.test_name}
                      </h3>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Calendar size={13} /> {formatDate(r.report_date)}
                        {r.test_category && (
                          <span>· Category: <strong style={{ color: 'var(--text-secondary)' }}>{r.test_category}</strong></span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.84375rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {r.diagnostics_org?.name || 'Diagnostic Center'}
                    </div>
                    {r.doctor?.full_name && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Ref: {r.doctor.full_name}
                      </div>
                    )}
                  </div>
                </div>

                {r.summary && (
                  <div style={{ background: 'var(--bg-surface-muted)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', fontSize: '0.84375rem', color: 'var(--text-primary)', lineHeight: 1.6, marginTop: 8 }}>
                    <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 4, letterSpacing: '0.05em' }}>
                      Results &amp; Clinical Findings
                    </span>
                    {r.summary}
                  </div>
                )}

                {r.doctor_notes && (
                  <div style={{ marginTop: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <strong>Consultant Remarks:</strong> {r.doctor_notes}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-default)', gap: 10 }}>
                  <div>
                    {r.document_path ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => handleViewDoc(e, r)}
                      >
                        <Eye size={13} /> View Attached Lab Report Scan
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Structured digital results
                      </span>
                    )}
                  </div>

                  <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    View Full Report <ChevronRight size={14} />
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={page} perPage={PER_PAGE} total={total} onPageChange={setPage} />
        </>
      )}

      <RecordDetailDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        record={selectedRecord}
      />

      {viewerPath && (
        <PdfViewerModal
          isOpen={Boolean(viewerPath)}
          onClose={() => setViewerPath(null)}
          filePath={viewerPath}
          title={viewerTitle}
        />
      )}
    </div>
  );
}
