import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Pill, Calendar, ChevronRight, Search, Eye, RefreshCw, Sparkles } from 'lucide-react';
import { usePatientPrescriptions } from '../../hooks/useMedicalRecords';
import { formatDate, parseMedications } from '../../lib/utils';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { PdfViewerModal } from '../../components/common/PdfViewerModal';
import { SkeletonTimeline } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';

const PER_PAGE = 20;

export function PatientPrescriptions() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { prescriptions, total, loading, error, refresh } = usePatientPrescriptions({
    page,
    perPage: PER_PAGE,
    search: debouncedSearch,
  });

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [viewerPath, setViewerPath] = useState(null);
  const [viewerTitle, setViewerTitle] = useState('');

  const handleOpenDetail = (presc) => {
    setSelectedRecord({
      record_type: 'prescription',
      record_reference_id: presc.id,
    });
    setDrawerOpen(true);
  };

  const handleViewDoc = (e, presc) => {
    e.stopPropagation();
    if (presc.document_path) {
      setViewerPath(presc.document_path);
      setViewerTitle(`Prescription — ${presc.diagnosis}`);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Prescriptions</h1>
          <p className="page-sub">
            Medications, clinical dosages, and treatment schedules issued by your authorized doctors.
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
            aria-label="Search prescriptions by diagnosis"
            placeholder="Search prescriptions by diagnosis…"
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
      ) : prescriptions.length === 0 ? (
        <EmptyState
          icon={Pill}
          title={debouncedSearch ? 'No Prescriptions Match Search' : 'No Prescriptions on Record'}
          description={debouncedSearch ? 'Try searching with a different diagnosis keyword.' : 'Your digital medical prescriptions will appear here when authorized doctors issue them.'}
        />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            {prescriptions.map((p) => {
              const meds = parseMedications(p.medications);
              return (
                <div
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  className="card card-hover"
                  style={{ padding: 'var(--sp-5)', cursor: 'pointer' }}
                  onClick={() => handleOpenDetail(p)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenDetail(p);
                    }
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 'var(--radius-md)', background: 'var(--color-blue-bg)', color: 'var(--color-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Pill size={20} />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                          {p.diagnosis || 'Clinical Prescription'}
                        </h3>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <Calendar size={13} /> {formatDate(p.prescription_date)}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.84375rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {p.doctor?.full_name || 'Authorized Doctor'}
                      </div>
                      {p.hospital?.name && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {p.hospital.name}
                        </div>
                      )}
                    </div>
                  </div>

                  {meds.length > 0 && (
                    <div style={{ background: 'var(--bg-surface-muted)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', marginTop: 8 }}>
                      <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>
                        Prescribed Medications ({meds.length})
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {meds.map((m, idx) => (
                          <div key={idx} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
                            <div>
                              <strong style={{ fontSize: '0.84375rem', color: 'var(--text-primary)' }}>{m.name}</strong>
                              <span style={{ fontSize: '0.75rem', color: 'var(--accent-text)', marginLeft: 8, fontWeight: 600 }}>{m.dosage}</span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {m.frequency} · {m.duration}
                              {m.instructions ? ` · (${m.instructions})` : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {p.instructions && (
                    <div style={{ marginTop: 10, fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      <strong>Doctor&apos;s Advice:</strong> {p.instructions}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-default)', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <Link
                        to={`/patient/ai-assistant?tab=prescription&rxId=${encodeURIComponent(p.id)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="btn btn-primary btn-sm"
                      >
                        <Sparkles size={13} /> Explain with AI
                      </Link>
                      {p.document_path ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={(e) => handleViewDoc(e, p)}
                        >
                          <Eye size={13} /> View Attached Prescription Scan
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Structured digital record
                        </span>
                      )}
                    </div>

                    <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Full Details <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              );
            })}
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
