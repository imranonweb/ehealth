import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Pill, Plus, Calendar, ChevronRight, Search, AlertCircle } from 'lucide-react';
import { prescriptionService } from '../../services/prescriptionService';
import { formatDate, parseMedications, formatPatientId } from '../../lib/utils';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { SkeletonTimeline } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';

const PER_PAGE = 20;

export function DoctorPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadPrescriptions() {
      setLoading(true);
      setError(null);
      try {
        const res = await prescriptionService.getMyPrescriptions({ page, perPage: PER_PAGE });
        if (active) {
          setPrescriptions(res.prescriptions || []);
          setTotal(res.total || 0);
        }
      } catch (err) {
        console.error('Failed to load doctor prescriptions:', err);
        if (active) setError(err?.message || 'Unable to load prescriptions.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPrescriptions();
    return () => {
      active = false;
    };
  }, [page]);

  const filtered = useMemo(() => {
    if (!search.trim()) return prescriptions;
    const q = search.toLowerCase();
    return prescriptions.filter((p) =>
      p.diagnosis?.toLowerCase().includes(q) ||
      p.patient?.full_name?.toLowerCase().includes(q) ||
      p.patient_identifier?.toLowerCase().includes(q)
    );
  }, [prescriptions, search]);

  const handleOpenDetail = (presc) => {
    setSelectedRecord({
      record_type: 'prescription',
      record_reference_id: presc.id,
    });
    setDrawerOpen(true);
  };

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Authored Prescriptions</h1>
          <p className="page-sub">
            Complete list of prescriptions issued by you across private chamber and affiliated hospitals.
          </p>
        </div>
        <Link to="/doctor/prescriptions/new" className="btn btn-primary btn-md">
          <Plus size={16} /> New Prescription
        </Link>
      </div>

      <div className="card" style={{ padding: 'var(--sp-4)', marginBottom: 'var(--sp-5)' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={16} className="input-icon" />
          <input
            type="text"
            className="input has-icon"
            aria-label="Filter authored prescriptions"
            placeholder="Filter by diagnosis, patient name, or Health ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {loading ? (
        <SkeletonTimeline count={3} />
      ) : error ? (
        <div className="card" style={{ padding: 'var(--sp-8)', textAlign: 'center' }}>
          <AlertCircle size={32} color="var(--color-danger)" style={{ margin: '0 auto 10px' }} />
          <p className="text-danger">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Pill}
          title={search ? 'No Matching Prescriptions' : 'No Prescriptions Issued'}
          description={search ? 'Try another diagnosis or patient name.' : 'Create digital e-prescriptions with structured dosages and instructions for your patients.'}
          actionLabel="Create Prescription"
          action={() => navigate('/doctor/prescriptions/new')}
        />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            {filtered.map((p) => {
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
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 'var(--radius-md)', background: 'var(--color-blue-bg)', color: 'var(--color-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Pill size={20} />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                          {p.diagnosis || 'Prescription'}
                        </h3>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <Calendar size={13} /> {formatDate(p.prescription_date)}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {p.patient?.full_name || 'Patient'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                        ID: {formatPatientId(p.patient_identifier || p.patient_id)}
                      </div>
                    </div>
                  </div>

                  {meds.length > 0 && (
                    <div style={{ background: 'var(--bg-surface-muted)', padding: '8px 12px', borderRadius: 'var(--radius-md)', display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {meds.map((m, idx) => (
                        <span key={idx} className="badge" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)' }}>
                          {m.name} ({m.dosage})
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-default)' }}>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      {p.hospital?.name || 'Private Chamber'}
                    </span>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      View Full Prescription <ChevronRight size={14} />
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
    </div>
  );
}
