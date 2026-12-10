import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BedDouble, Plus, AlertCircle, Activity, Eye, LogOut, Pill } from 'lucide-react';
import { hospitalService } from '../../services/hospitalService';
import { formatDate, formatPatientId, getInitials, stringToColor } from '../../lib/utils';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { useToast } from '../../contexts/ToastContext';

const PER_PAGE = 20;

export function HospitalVisits() {
  const [visits, setVisits] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Discharge modal state
  const [dischargeTarget, setDischargeTarget] = useState(null);
  const [dischargeDate, setDischargeDate] = useState(new Date().toISOString().split('T')[0]);
  const [dischargeSummary, setDischargeSummary] = useState('');
  const [dischargeNotes, setDischargeNotes] = useState('');
  const [discharging, setDischarging] = useState(false);

  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const loadVisits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hospitalService.getVisits({ page, perPage: PER_PAGE });
      setVisits(res.visits || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Error fetching hospital visits:', err);
      toastError(err?.message || 'Failed to load hospital visits.');
    } finally {
      setLoading(false);
    }
  }, [page, toastError]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadVisits();
    });
  }, [loadVisits]);

  const handleOpenDetail = (v) => {
    setSelectedRecord({
      record_type: 'hospital_visit',
      record_reference_id: v.id,
    });
    setDrawerOpen(true);
  };

  const openDischargeModal = (v) => {
    setDischargeTarget(v);
    const today = new Date().toISOString().split('T')[0];
    setDischargeDate(today >= v.admission_date ? today : v.admission_date);
    setDischargeSummary(v.diagnosis_summary || '');
    setDischargeNotes(v.notes || '');
  };

  const handleDischargeSubmit = async (e) => {
    e.preventDefault();
    if (!dischargeTarget) return;
    if (dischargeDate < dischargeTarget.admission_date) {
      toastError('Discharge date cannot be earlier than admission date.');
      return;
    }

    setDischarging(true);
    try {
      await hospitalService.dischargeVisit(dischargeTarget.id, {
        dischargeDate,
        diagnosisSummary: dischargeSummary.trim(),
        notes: dischargeNotes.trim(),
      });
      success('Patient encounter marked as discharged.');
      setDischargeTarget(null);
      loadVisits();
    } catch (err) {
      toastError(err?.message || 'Failed to discharge patient.');
    } finally {
      setDischarging(false);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="h2" style={{ margin: 0 }}>Hospital Patient Registry &amp; Visits</h1>
          <p className="body-sm text-muted" style={{ margin: '4px 0 0 0' }}>
            Comprehensive directory of all inpatient admissions, emergency care, and outpatient encounters.
          </p>
        </div>
        <Link to="/hospital/visits/new" className="btn btn-primary btn-md">
          <Plus size={16} /> New Patient Visit
        </Link>
      </div>

      <div className="card" style={{ overflow: 'hidden', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-default)' }}>
        {loading ? (
          <div style={{ padding: 'var(--sp-8) var(--sp-6)' }}>
            <SkeletonTable rows={5} cols={6} />
          </div>
        ) : visits.length === 0 ? (
          <div style={{ padding: 'var(--sp-10) var(--sp-6)' }}>
            <EmptyState
              icon={BedDouble}
              title="No Patient Encounters Recorded"
              description="Record inpatient admissions, emergency care, or outpatient consults."
              actionLabel="Record Patient Visit"
              action={() => navigate('/hospital/visits/new')}
            />
          </div>
        ) : (
          <>
            <div className="table-container card-table-wrap">
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead className="table-header">
                  <tr>
                    <th className="table-head" style={{ padding: '14px 24px' }}>Patient</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Encounter Type</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Department</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Dates &amp; Timeline</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Diagnosis &amp; Reason</th>
                    <th className="table-head" style={{ padding: '14px 20px' }}>Status</th>
                    <th className="table-head" style={{ textAlign: 'right', padding: '14px 24px' }}>Actions</th>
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
                      <tr key={v.id} className="table-row">
                        <td className="table-cell" style={{ padding: '18px 24px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div
                              style={{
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
                              }}
                            >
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
                                {formatPatientId(v.patient_identifier || v.patient_id)}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 10px',
                              borderRadius: 'var(--radius-full)',
                              backgroundColor: isEmergency ? 'var(--color-danger-bg)' : isInpatient ? 'var(--color-blue-bg)' : 'var(--color-teal-bg)',
                              color: isEmergency ? 'var(--color-danger)' : isInpatient ? 'var(--color-blue)' : 'var(--color-teal)',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              textTransform: 'capitalize',
                            }}
                          >
                            {isEmergency ? <AlertCircle size={13} /> : isInpatient ? <BedDouble size={13} /> : <Activity size={13} />}
                            <span>{v.visit_type?.replace('_', ' ') || 'General Visit'}</span>
                          </div>
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px', color: 'var(--text-secondary)' }}>
                          {v.department || 'General'}
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                            Admitted: <span style={{ fontWeight: 600 }}>{formatDate(v.admission_date)}</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            {v.discharge_date ? `Discharged: ${formatDate(v.discharge_date)}` : 'Currently Admitted'}
                          </div>
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px' }}>
                          <div style={{ maxWidth: 240, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-primary)', fontWeight: 500 }}>
                            {v.diagnosis_summary || v.reason || '—'}
                          </div>
                        </td>
                        <td className="table-cell" style={{ padding: '18px 20px' }}>
                          <span className={`badge ${isOpen ? 'badge-warning' : 'badge-success'}`}>
                            {isOpen ? 'Open Encounter' : 'Completed'}
                          </span>
                        </td>
                        <td className="table-cell" style={{ textAlign: 'right', padding: '18px 24px' }}>
                          <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            {isOpen && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => openDischargeModal(v)}
                              >
                                <LogOut size={13} /> Discharge
                              </button>
                            )}
                            <Link
                              to={`/hospital/prescriptions/new?patientId=${encodeURIComponent(v.patient_id)}&visitId=${encodeURIComponent(v.id)}`}
                              className="btn btn-secondary btn-sm"
                            >
                              <Pill size={13} /> Discharge Rx
                            </Link>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleOpenDetail(v)}
                            >
                              <Eye size={13} /> Details
                            </button>
                          </div>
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

      <Modal
        isOpen={Boolean(dischargeTarget)}
        onClose={() => setDischargeTarget(null)}
        title="Discharge Patient & Complete Visit"
        width={480}
      >
        <form onSubmit={handleDischargeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Patient: <strong>{dischargeTarget?.patient?.full_name || 'Patient'}</strong> · Admitted{' '}
            <strong>{formatDate(dischargeTarget?.admission_date)}</strong>
          </div>

          <div className="field">
            <label htmlFor="discharge-date" className="field-label">Discharge Date *</label>
            <input
              id="discharge-date"
              className="input"
              type="date"
              min={dischargeTarget?.admission_date || undefined}
              value={dischargeDate}
              onChange={(e) => setDischargeDate(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="discharge-summary" className="field-label">Final Diagnosis &amp; Discharge Summary</label>
            <textarea
              id="discharge-summary"
              className="textarea"
              placeholder="Condition at discharge, clinical course summary…"
              value={dischargeSummary}
              onChange={(e) => setDischargeSummary(e.target.value)}
              style={{ minHeight: 88 }}
            />
          </div>

          <div className="field">
            <label htmlFor="discharge-notes" className="field-label">Follow-Up Instructions / Notes (Optional)</label>
            <textarea
              id="discharge-notes"
              className="textarea"
              placeholder="Follow-up schedule or ward notes…"
              value={dischargeNotes}
              onChange={(e) => setDischargeNotes(e.target.value)}
              style={{ minHeight: 70 }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary btn-md" onClick={() => setDischargeTarget(null)}>
              Cancel
            </button>
            <Button type="submit" variant="primary" size="md" isLoading={discharging} loadingLabel="Discharging…">
              <LogOut size={15} /> Complete Discharge
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
