import { useState, useEffect } from 'react';
import {
  Stethoscope, Building2, FlaskConical, MapPin, Mail,
  ShieldCheck, RefreshCw, CheckCircle2, XCircle, ShieldOff,
  Bell, Clock, Loader2, History, AlertTriangle
} from 'lucide-react';
import { usePatientProviders, usePatientAccessRequests } from '../../hooks/useMedicalRecords';
import { patientService } from '../../services/patientService';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { getInitials, formatDate } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';

export function PatientProviders() {
  const { providers, loading: providersLoading, error: providersError, refresh: refreshProviders } = usePatientProviders();
  const { requests, loading: requestsLoading, refresh: refreshRequests } = usePatientAccessRequests();
  const { success, error: toastError } = useToast();
  const [activeTab, setActiveTab] = useState('all');
  const [acting, setActing] = useState({});
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const refresh = () => {
    refreshProviders();
    refreshRequests();
  };

  useEffect(() => {
    if (activeTab !== 'audit') return undefined;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setAuditLoading(true);
        return patientService.getAuditLogs();
      })
      .then((logs) => {
        if (active) setAuditLogs(logs);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuditLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const activeProviders = providers.filter((p) => p.status === 'active');
  const doctors = activeProviders.filter((p) => p.provider_type === 'doctor');
  const hospitals = activeProviders.filter((p) => p.provider_type === 'hospital');
  const diagnostics = activeProviders.filter((p) => p.provider_type === 'diagnostics');

  const displayedProviders = activeTab === 'doctors'
    ? doctors
    : activeTab === 'hospitals'
    ? hospitals
    : activeTab === 'diagnostics'
    ? diagnostics
    : activeProviders;

  const handleApprove = async (rel) => {
    setActing((prev) => ({ ...prev, [rel.id]: true }));
    try {
      await patientService.approveAccessRequest(rel.id);
      success(`Access approved for ${rel.organization?.name || rel.provider?.full_name || 'provider'}.`);
      refresh();
    } catch (err) {
      toastError(err.message || 'Failed to approve access.');
    } finally {
      setActing((prev) => ({ ...prev, [rel.id]: false }));
    }
  };

  const handleReject = async (rel, label = 'rejected') => {
    setActing((prev) => ({ ...prev, [rel.id]: true }));
    try {
      await patientService.revokeAccess(rel.id);
      success(`Access ${label} for ${rel.organization?.name || rel.provider?.full_name || 'provider'}.`);
      setRevokeTarget(null);
      refresh();
    } catch (err) {
      toastError(err.message || 'Failed to update access.');
    } finally {
      setActing((prev) => ({ ...prev, [rel.id]: false }));
    }
  };

  const getProviderName = (rel) =>
    rel.organization?.name || rel.provider?.full_name || 'Healthcare Provider';

  const getProviderType = (rel) => {
    const t = rel.provider_type || rel.provider?.role;
    if (t === 'doctor') return 'Treating Doctor';
    if (t === 'diagnostics') return 'Diagnostic Lab';
    return 'Hospital Facility';
  };

  const avatarClass = (rel) => {
    const t = rel.provider_type || rel.provider?.role;
    if (t === 'doctor') return 'avatar-blue';
    if (t === 'diagnostics') return 'avatar-purple';
    return 'avatar-teal';
  };

  const badgeClass = (rel) => {
    const t = rel.provider_type || rel.provider?.role;
    if (t === 'doctor') return 'badge-blue';
    if (t === 'diagnostics') return 'badge-purple';
    return 'badge-primary';
  };

  const loading = providersLoading || requestsLoading;

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Healthcare Providers &amp; Care Network</h1>
          <p className="page-sub">
            Manage who can view your medical records. Approve, revoke, or audit access below.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {/* Pending Access Requests */}
      {requests.length > 0 && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Bell size={18} color="var(--color-warning)" />
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Pending Access Requests ({requests.length})
            </h2>
          </div>

          <div className="grid-3" style={{ gap: 'var(--sp-4)' }}>
            {requests.map((rel) => {
              const name = getProviderName(rel);
              const isActing = acting[rel.id];

              return (
                <div
                  key={rel.id}
                  className="card"
                  style={{
                    padding: 'var(--sp-5)',
                    border: '2px solid var(--color-warning)',
                    background: 'var(--color-warning-bg)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <Clock size={18} color="var(--color-warning)" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--text-primary)' }}>{name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {getProviderType(rel)} &middot; Requested {formatDate(rel.created_at)}
                      </div>
                    </div>
                  </div>

                  {rel.request_note && (
                    <div
                      style={{
                        padding: '8px 12px',
                        background: 'var(--bg-surface)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.8125rem',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.5,
                        marginBottom: 12,
                        borderLeft: '3px solid var(--color-warning)',
                      }}
                    >
                      <strong>Reason:</strong> {rel.request_note}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isActing}
                      onClick={() => handleApprove(rel)}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        background: 'var(--color-success)',
                        color: '#fff',
                        border: 'none',
                        fontWeight: 700,
                      }}
                    >
                      {isActing ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={isActing}
                      onClick={() => handleReject(rel, 'rejected')}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                    >
                      {isActing ? <Loader2 size={14} className="spin" /> : <XCircle size={14} />}
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Security Info Card */}
      <div
        className="card"
        style={{
          padding: '16px 20px',
          marginBottom: 'var(--sp-6)',
          backgroundColor: 'var(--accent-subtle)',
          borderColor: 'rgba(13,148,136,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <ShieldCheck size={26} color="var(--accent-text)" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          <strong>Access Governance:</strong> Only providers with <strong>ACTIVE ACCESS</strong> can inspect
          your longitudinal medical history or add new clinical entries. You can revoke access at any time.
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 'var(--sp-6)', borderBottom: '1px solid var(--border-default)', paddingBottom: 10, flexWrap: 'wrap' }}>
        {[
          { key: 'all', label: `All Active (${activeProviders.length})` },
          { key: 'doctors', label: `Doctors (${doctors.length})`, icon: Stethoscope },
          { key: 'hospitals', label: `Hospitals (${hospitals.length})`, icon: Building2 },
          { key: 'diagnostics', label: `Diagnostic Labs (${diagnostics.length})`, icon: FlaskConical },
          { key: 'audit', label: 'Access Audit Log', icon: History },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={`btn btn-sm ${activeTab === key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab(key)}
          >
            {Icon && <Icon size={14} />} {label}
          </button>
        ))}
      </div>

      {activeTab === 'audit' ? (
        <div className="card" style={{ padding: 'var(--sp-6)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 14 }}>
            Consent &amp; Record Audit Trail
          </h3>
          {auditLoading ? (
            <SkeletonCard />
          ) : auditLogs.length === 0 ? (
            <EmptyState
              icon={History}
              title="No Audit Events Yet"
              description="Access requests, approvals, revocations, and clinical additions targeting your record will appear here."
            />
          ) : (
            <div className="table-wrap" style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Entity</th>
                    <th>Actor</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <span className="badge badge-primary">{log.action}</span>
                      </td>
                      <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{log.entity_type}</td>
                      <td style={{ fontSize: '0.8125rem' }}>
                        {log.actor?.full_name || 'System'} {log.actor?.role ? `(${log.actor.role})` : ''}
                      </td>
                      <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                        {formatDate(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : loading ? (
        <div className="grid-3" style={{ gap: 'var(--sp-5)' }}>
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : providersError ? (
        <div className="card" style={{ padding: 'var(--sp-8)', textAlign: 'center' }}>
          <p className="text-danger">{providersError}</p>
        </div>
      ) : displayedProviders.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No Active Healthcare Providers"
          description="Healthcare providers you approve will appear here with ACTIVE ACCESS status."
        />
      ) : (
        <div className="grid-3" style={{ gap: 'var(--sp-5)' }}>
          {displayedProviders.map((rel) => {
            const name = getProviderName(rel);
            const orgName = rel.organization?.name;
            const email = rel.provider?.email || rel.organization?.email;
            const address = rel.organization?.address;
            const isActing = acting[rel.id];

            return (
              <div key={rel.id} className="card" style={{ padding: 'var(--sp-6)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className={`avatar avatar-md ${avatarClass(rel)}`}>{getInitials(name)}</div>
                      <div>
                        <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>{name}</h3>
                        <span className={`badge ${badgeClass(rel)}`} style={{ marginTop: 4 }}>{getProviderType(rel)}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 12 }}>
                    {orgName && rel.provider_type === 'doctor' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Building2 size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                        <span>Chamber / Hospital: <strong>{orgName}</strong></span>
                      </div>
                    )}
                    {address && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <MapPin size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: '0.75rem' }}>{address}</span>
                      </div>
                    )}
                    {email && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Mail size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: '0.75rem' }}>{email}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border-default)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status:</span>
                    <span className="badge badge-success">ACTIVE ACCESS</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm w-full"
                    disabled={isActing}
                    onClick={() => setRevokeTarget(rel)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--color-danger)', borderColor: 'var(--color-danger)', width: '100%' }}
                  >
                    <ShieldOff size={13} />
                    Revoke Access
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Revoke Access Confirmation Modal */}
      <Modal
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title="Revoke Provider Access"
        width={440}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <AlertTriangle size={20} />
            </div>
            <div>
              <p style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px' }}>
                Revoke access for {revokeTarget ? getProviderName(revokeTarget) : ''}?
              </p>
              <p className="body-sm text-muted" style={{ margin: 0 }}>
                They will no longer be able to view your longitudinal history or add new clinical records unless you approve a future request.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary btn-md" onClick={() => setRevokeTarget(null)}>
              Cancel
            </button>
            <Button
              type="button"
              variant="danger"
              size="md"
              isLoading={Boolean(revokeTarget && acting[revokeTarget.id])}
              loadingLabel="Revoking…"
              onClick={() => revokeTarget && handleReject(revokeTarget, 'revoked')}
            >
              Confirm Revoke
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
