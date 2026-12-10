import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Pill, FlaskConical, BedDouble, ArrowRight,
  ShieldCheck, Heart, Sparkles, Building2, ChevronRight, Copy, Check,
  Bell, Calendar, Video, Plus
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { patientService } from '../../services/patientService';
import { appointmentService } from '../../services/appointmentService';
import { MedicalTimeline } from '../../components/records/MedicalTimeline';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { HealthTrackingWidgets } from '../../components/dashboard/HealthTrackingWidgets';
import { AppointmentBookingModal } from '../../components/appointments/AppointmentBookingModal';
import { TelemedicineModal } from '../../components/appointments/TelemedicineModal';
import { formatPatientId, formatDate, parseMedications } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';
import { useLanguage } from '../../contexts/LanguageContext';
import './Dashboard.css';

export function PatientDashboard() {
  const { profile } = useAuth();
  const { info, error: toastError } = useToast();
  const { t } = useLanguage();

  const [dashboardData, setDashboardData] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [telemedicineTarget, setTelemedicineTarget] = useState(null);

  const profileId = profile?.id;

  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [data, pending, appts] = await Promise.all([
          patientService.getDashboardData(),
          patientService.getPendingAccessRequests().catch(() => []),
          appointmentService.getPatientAppointments(profileId).catch(() => []),
        ]);
        if (active) {
          setDashboardData(data);
          setPendingRequests(Array.isArray(pending) ? pending : []);
          setAppointments((appts || []).filter((a) => a.status === 'scheduled'));
        }
      } catch (err) {
        console.error('Failed to load patient dashboard data:', err);
        if (active) setError('Unable to load clinical records from the secure server.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [profileId]);

  const handleViewDetail = (record) => {
    setSelectedRecord(record);
    setDrawerOpen(true);
  };

  const handleOpenHighlight = (type, id) => {
    setSelectedRecord({
      record_type: type,
      record_reference_id: id,
    });
    setDrawerOpen(true);
  };

  const patientName = profile?.full_name || 'Patient';
  const patientId = profile?.patient_profile?.patient_identifier || profile?.id;
  const bloodGroup = profile?.blood_group || profile?.patient_profile?.blood_group || t('patient.notRecorded');
  const allergies = profile?.patient_profile?.allergies || t('patient.notRecorded');
  const emergencyContact = profile?.patient_profile?.emergency_contact || t('patient.notRecorded');

  const getLocalizedGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('patient.greetMorning');
    if (hour < 17) return t('patient.greetAfternoon');
    return t('patient.greetEvening');
  };

  const copyPatientId = async () => {
    if (!patientId) return;
    try {
      await navigator.clipboard.writeText(formatPatientId(patientId));
      setCopied(true);
      info('Patient ID copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toastError('Unable to copy Patient ID in this browser context.');
    }
  };

  return (
    <div className="dashboard-container patient-dashboard">
      {/* Pending Consent Request Alert */}
      {pendingRequests.length > 0 && (
        <div
          className="card"
          role="region"
          aria-label="Pending access requests"
          style={{
            padding: '14px 18px',
            marginBottom: 'var(--sp-5)',
            border: '1.5px solid var(--color-warning)',
            background: 'var(--color-warning-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={18} color="var(--color-warning)" />
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {t('patient.pendingConsentPrefix')} {pendingRequests.length}{' '}
              {pendingRequests.length === 1 ? t('patient.pendingConsentSingle') : t('patient.pendingConsentPlural')}
            </span>
          </div>
          <Link to="/patient/providers" className="btn btn-primary btn-sm">
            {t('patient.reviewRequests')} <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* 1. Header Section */}
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className="badge badge-primary">
              <ShieldCheck size={13} /> {t('patient.vaultBadge')}
            </span>
          </div>
          <h1 className="page-title">
            {getLocalizedGreeting()}, {patientName}
          </h1>
          <p className="page-sub">
            {t('patient.dashboardSub')}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-md" onClick={() => setShowBookingModal(true)}>
            <Calendar size={16} color="var(--accent)" /> {t('common.bookAppointment')}
          </button>
          <Link to="/patient/ai-assistant" className="btn btn-secondary btn-md">
            <Sparkles size={16} color="var(--accent)" /> {t('patient.aiAssistantBtn')}
          </Link>
          <Link to="/patient/history" className="btn btn-primary btn-md">
            <Activity size={16} /> {t('patient.fullHistoryBtn')}
          </Link>
        </div>
      </div>

      {/* 2. Patient Identity & Clinical Summary Ribbon */}
      <div className="patient-identity-ribbon">
        <div className="card identity-card">
          <div className="identity-label">
            <span>{t('patient.healthIdLabel')}</span>
            <button
              type="button"
              onClick={copyPatientId}
              className="copy-btn"
              title="Copy Unique Health ID"
            >
              {copied ? <Check size={13} color="var(--color-success)" /> : <Copy size={13} />}
            </button>
          </div>
          <div className="identity-value highlight">
            {formatPatientId(patientId)}
          </div>
        </div>

        <div className="card identity-card">
          <div className="identity-label">{t('patient.bloodGroupLabel')}</div>
          <div className="identity-value danger-text">
            <Heart size={16} fill="var(--color-danger)" color="var(--color-danger)" /> {bloodGroup}
          </div>
        </div>

        <div className="card identity-card">
          <div className="identity-label">{t('patient.allergiesLabel')}</div>
          <div className="identity-value" style={{ fontSize: '0.875rem' }}>
            {allergies}
          </div>
        </div>

        <div className="card identity-card">
          <div className="identity-label">{t('patient.emergencyContactLabel')}</div>
          <div className="identity-value" style={{ fontSize: '0.875rem' }}>
            {emergencyContact}
          </div>
        </div>
      </div>

      {/* 3. Subtle & Informative Overview Cards */}
      <div className="dashboard-stats-grid">
        <Link to="/patient/prescriptions" className="stat-card-link">
          <div className="card card-hover stat-card">
            <div className="stat-icon-wrap blue">
              <Pill size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{t('patient.statRx')}</div>
              <div className="stat-number">
                {loading ? '…' : (dashboardData?.stats?.prescriptions || 0)}
              </div>
            </div>
          </div>
        </Link>

        <Link to="/patient/reports" className="stat-card-link">
          <div className="card card-hover stat-card">
            <div className="stat-icon-wrap purple">
              <FlaskConical size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{t('patient.statReports')}</div>
              <div className="stat-number">
                {loading ? '…' : (dashboardData?.stats?.reports || 0)}
              </div>
            </div>
          </div>
        </Link>

        <Link to="/patient/hospital-records" className="stat-card-link">
          <div className="card card-hover stat-card">
            <div className="stat-icon-wrap teal">
              <BedDouble size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{t('patient.statVisits')}</div>
              <div className="stat-number">
                {loading ? '…' : (dashboardData?.stats?.visits || 0)}
              </div>
            </div>
          </div>
        </Link>

        <Link to="/patient/providers" className="stat-card-link">
          <div className="card card-hover stat-card">
            <div className="stat-icon-wrap green">
              <Building2 size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-label">{t('patient.statProviders')}</div>
              <div className="stat-number">
                {loading ? '…' : (dashboardData?.stats?.providers || 0)}
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Daily Health Tracking Widgets */}
      <HealthTrackingWidgets patientId={profileId} />

      {/* New Account Onboarding Guide (Shown when records are empty) */}
      {!loading && (!dashboardData?.stats?.prescriptions && !dashboardData?.stats?.reports && !dashboardData?.stats?.visits) && (
        <div className="card" style={{ padding: '24px', marginBottom: 'var(--sp-8)', borderRadius: 'var(--radius-xl)', border: '1.5px solid var(--accent)', background: 'linear-gradient(135deg, var(--accent-subtle), var(--bg-surface))' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Sparkles size={24} />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 800, marginBottom: 4 }}>
                {t('patient.welcomeTitle')}
              </h2>
              <p className="body-sm text-secondary" style={{ marginBottom: 16, lineHeight: 1.6 }}>
                {t('patient.welcomeSub')}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div style={{ background: 'var(--bg-surface)', padding: '14px 16px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-default)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--accent)', marginBottom: 4 }}>
                    {t('patient.welcomeStep1Title')}
                  </div>
                  <p className="caption text-muted">
                    {t('patient.welcomeStep1Desc')} (<strong style={{ color: 'var(--text-primary)' }}>{formatPatientId(patientId)}</strong>)
                  </p>
                </div>

                <div style={{ background: 'var(--bg-surface)', padding: '14px 16px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-default)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--accent)', marginBottom: 4 }}>
                    {t('patient.welcomeStep2Title')}
                  </div>
                  <p className="caption text-muted">
                    {t('patient.welcomeStep2Desc')}
                  </p>
                </div>

                <div style={{ background: 'var(--bg-surface)', padding: '14px 16px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-default)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--accent)', marginBottom: 4 }}>
                    {t('patient.welcomeStep3Title')}
                  </div>
                  <p className="caption text-muted">
                    <Link to="/patient/ai-assistant" style={{ color: 'var(--accent)', fontWeight: 600 }}>{t('patient.aiAssistantBtn')}</Link> — {t('patient.welcomeStep3Desc')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Latest Clinical Highlights Grid */}
      <div style={{ marginBottom: 'var(--sp-8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-4)' }}>
          <h2 className="section-title">{t('patient.highlightsTitle')}</h2>
          <span className="caption">{t('patient.highlightsSub')}</span>
        </div>

        <div className="grid-3">
          {/* Latest Prescription */}
          <div className="card highlight-box">
            <div>
              <div className="highlight-header">
                <span className="badge badge-blue">
                  <Pill size={13} /> {t('patient.latestRx')}
                </span>
                <span className="highlight-date">
                  {dashboardData?.latestPrescription ? formatDate(dashboardData.latestPrescription.prescription_date) : ''}
                </span>
              </div>

              {dashboardData?.latestPrescription ? (
                <div style={{ marginTop: 8 }}>
                  <h3 className="highlight-title">
                    {dashboardData.latestPrescription.diagnosis}
                  </h3>
                  <div className="highlight-sub">
                    {dashboardData.latestPrescription.doctor?.full_name || 'Doctor'} · {dashboardData.latestPrescription.hospital?.name || 'Clinic'}
                  </div>

                  {parseMedications(dashboardData.latestPrescription.medications).length > 0 && (
                    <div className="med-pills-wrap">
                      {parseMedications(dashboardData.latestPrescription.medications).slice(0, 2).map((m, idx) => (
                        <span key={idx} className="med-pill-tag">
                          {m.name} ({m.dosage})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted" style={{ fontSize: '0.84375rem', margin: '14px 0' }}>{t('patient.noRx')}</p>
              )}
            </div>

            {dashboardData?.latestPrescription && (
              <button
                type="button"
                className="btn btn-secondary btn-sm w-full"
                onClick={() => handleOpenHighlight('prescription', dashboardData.latestPrescription.id)}
              >
                {t('patient.viewRxDetails')} <ChevronRight size={14} />
              </button>
            )}
          </div>

          {/* Latest Diagnostic Report */}
          <div className="card highlight-box">
            <div>
              <div className="highlight-header">
                <span className="badge badge-purple">
                  <FlaskConical size={13} /> {t('patient.latestLab')}
                </span>
                <span className="highlight-date">
                  {dashboardData?.latestReport ? formatDate(dashboardData.latestReport.report_date) : ''}
                </span>
              </div>

              {dashboardData?.latestReport ? (
                <div style={{ marginTop: 8 }}>
                  <h3 className="highlight-title">
                    {dashboardData.latestReport.test_name}
                  </h3>
                  <div className="highlight-sub">
                    {dashboardData.latestReport.diagnostics_org?.name || 'Diagnostic Center'}
                  </div>
                  <p className="highlight-desc">
                    {dashboardData.latestReport.summary}
                  </p>
                </div>
              ) : (
                <p className="text-muted" style={{ fontSize: '0.84375rem', margin: '14px 0' }}>{t('patient.noLab')}</p>
              )}
            </div>

            {dashboardData?.latestReport && (
              <button
                type="button"
                className="btn btn-secondary btn-sm w-full"
                onClick={() => handleOpenHighlight('diagnostic_report', dashboardData.latestReport.id)}
              >
                {t('patient.viewLabDetails')} <ChevronRight size={14} />
              </button>
            )}
          </div>

          {/* Latest Hospital Encounter */}
          <div className="card highlight-box">
            <div>
              <div className="highlight-header">
                <span className="badge badge-primary">
                  <BedDouble size={13} /> {t('patient.latestVisit')}
                </span>
                <span className="highlight-date">
                  {dashboardData?.latestVisit ? formatDate(dashboardData.latestVisit.admission_date) : ''}
                </span>
              </div>

              {dashboardData?.latestVisit ? (
                <div style={{ marginTop: 8 }}>
                  <h3 className="highlight-title">
                    {dashboardData.latestVisit.department || 'Encounter'}
                  </h3>
                  <div className="highlight-sub">
                    {dashboardData.latestVisit.hospital?.name || 'Hospital'} · {dashboardData.latestVisit.visit_type?.replace('_', ' ').toUpperCase()}
                  </div>
                  <p className="highlight-desc">
                    {dashboardData.latestVisit.diagnosis_summary || dashboardData.latestVisit.reason}
                  </p>
                </div>
              ) : (
                <p className="text-muted" style={{ fontSize: '0.84375rem', margin: '14px 0' }}>{t('patient.noVisit')}</p>
              )}
            </div>

            {dashboardData?.latestVisit && (
              <button
                type="button"
                className="btn btn-secondary btn-sm w-full"
                onClick={() => handleOpenHighlight('hospital_visit', dashboardData.latestVisit.id)}
              >
                {t('patient.viewVisitDetails')} <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5. Main Content: Signature Medical History Timeline */}
      <div className="dashboard-main-split">
        {/* Timeline Column */}
        <div className="card" style={{ padding: 'var(--sp-6)', borderRadius: 'var(--radius-xl)' }}>
          <div className="timeline-header-wrap">
            <div>
              <h2 className="card-title" style={{ fontSize: '1.0625rem' }}>
                {t('patient.recentHistoryTitle')}
              </h2>
              <p className="caption" style={{ marginTop: 2 }}>
                {t('patient.recentHistorySub')}
              </p>
            </div>
            <Link to="/patient/history" className="btn btn-ghost btn-sm">
              {t('patient.viewFullTimeline')} <ArrowRight size={14} />
            </Link>
          </div>

          <MedicalTimeline
            records={dashboardData?.recentRecords || []}
            loading={loading}
            error={error}
            onViewDetail={handleViewDetail}
            emptyMessage={t('patient.emptyTimeline')}
          />
        </div>

        {/* Right Sidebar: Appointments, AI Assistant & Care Providers */}
        <div className="dashboard-side-col">
          {/* Upcoming Appointments & Telemedicine Bento Card */}
          <div className="card" style={{ padding: 'var(--sp-5)', borderRadius: 'var(--radius-xl)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={16} color="var(--accent)" /> {t('patient.upcomingVisits')} ({appointments.length})
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowBookingModal(true)}>
                <Plus size={14} /> {t('common.bookAppointment')}
              </button>
            </div>

            {appointments.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p className="body-sm text-muted" style={{ margin: 0 }}>
                  {t('patient.noUpcomingVisits')}
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowBookingModal(true)}>
                  {t('patient.scheduleVisitBtn')}
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {appointments.slice(0, 3).map((appt) => (
                  <div
                    key={appt.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-muted)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.84375rem' }}>{appt.doctor_name}</strong>
                      <span className={`badge ${appt.visit_type === 'telemedicine' ? 'badge-primary' : 'badge-info'}`} style={{ fontSize: '0.625rem' }}>
                        {appt.visit_type === 'telemedicine' ? t('common.telemedicine') : t('common.inPerson')}
                      </span>
                    </div>
                    <div className="caption">
                      {t(`spec.${appt.specialty}`, appt.specialty)} · {appt.appointment_date} · {appt.time_slot}
                    </div>
                    {appt.visit_type === 'telemedicine' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ marginTop: 2 }}
                        onClick={() => setTelemedicineTarget(appt)}
                      >
                        <Video size={13} /> {t('patient.joinVideoCall')}
                      </button>
                    )}
                  </div>
                ))}
                <Link to="/patient/appointments" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent)', textDecoration: 'none' }}>
                  {t('patient.manageAppointments')} →
                </Link>
              </div>
            )}
          </div>

          {/* AI Health Assistant Box */}
          <div className="card ai-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div className="ai-icon-wrap">
                <Sparkles size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  {t('patient.aiAssistantBtn')}
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600 }}>
                  {t('patient.aiSub')}
                </span>
              </div>
            </div>

            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 12 }}>
              {t('patient.aiDesc')}
            </p>

            <div className="ai-disclaimer-pill">
              ⚠️ {t('patient.aiWarning')}
            </div>

            <Link to="/patient/ai-assistant" className="btn btn-primary btn-md w-full">
              <Sparkles size={15} /> {t('patient.openAiBtn')}
            </Link>
          </div>

          {/* Connected Providers Summary */}
          <div className="card" style={{ padding: 'var(--sp-5)', borderRadius: 'var(--radius-xl)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: 700, margin: 0 }}>
                {t('patient.authorizedProviders')} ({dashboardData?.providers?.length || 0})
              </h3>
              <Link to="/patient/providers" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent)', textDecoration: 'none' }}>
                {t('patient.viewAll')} →
              </Link>
            </div>

            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="skeleton" style={{ height: 42 }} />
                <div className="skeleton" style={{ height: 42 }} />
              </div>
            ) : dashboardData?.providers?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {dashboardData.providers.map((p) => (
                  <div key={p.id} className="provider-mini-chip">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                        {p.provider?.full_name || p.organization?.name || 'Care Provider'}
                      </div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                        {p.provider_type} {p.organization?.name ? `· ${p.organization.name}` : ''}
                      </div>
                    </div>
                    <span className="badge badge-success" style={{ fontSize: '0.625rem' }}>{t('common.active')}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted" style={{ fontSize: '0.8125rem' }}>{t('patient.noProviders')}</p>
            )}
          </div>
        </div>
      </div>

      {/* Record Detail Drawer */}
      <RecordDetailDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        record={selectedRecord}
      />

      <AppointmentBookingModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        onBooked={(created) => setAppointments((prev) => [created, ...prev])}
      />

      <TelemedicineModal
        isOpen={Boolean(telemedicineTarget)}
        onClose={() => setTelemedicineTarget(null)}
        appointment={telemedicineTarget}
      />
    </div>
  );
}
