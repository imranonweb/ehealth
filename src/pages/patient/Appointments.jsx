import { useState, useEffect, useCallback } from 'react';
import { Calendar, Video, Building2, Plus, Clock, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { appointmentService } from '../../services/appointmentService';
import { AppointmentBookingModal } from '../../components/appointments/AppointmentBookingModal';
import { TelemedicineModal } from '../../components/appointments/TelemedicineModal';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/shadcn/Tabs';
import { Badge } from '../../components/ui/shadcn/Badge';

export function PatientAppointments() {
  const { profile, user } = useAuth();
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();
  const patientId = profile?.id || user?.id;

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming');
  const [showBooking, setShowBooking] = useState(false);
  const [telemedicineTarget, setTelemedicineTarget] = useState(null);

  const loadAppointments = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    try {
      const list = await appointmentService.getPatientAppointments(patientId);
      setAppointments(list);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadAppointments();
    });
  }, [loadAppointments]);

  const handleCancel = async (appt) => {
    try {
      await appointmentService.cancelAppointment(appt.id, patientId);
      setAppointments((prev) =>
        prev.map((item) => (item.id === appt.id ? { ...item, status: 'cancelled' } : item))
      );
      success(`Cancelled appointment with ${appt.doctor_name}`);
    } catch (err) {
      toastError(err?.message || 'Unable to cancel appointment.');
    }
  };

  const visibleAppointments = appointments.filter((a) =>
    filter === 'upcoming' ? a.status === 'scheduled' : true
  );

  return (
    <div className="dashboard-container">
      <PageHeader
        title={t('appts.title')}
        subtitle={t('appts.subtitle')}
        actions={
          <button type="button" className="btn btn-primary btn-md" onClick={() => setShowBooking(true)}>
            <Plus size={16} /> {t('common.bookAppointment')}
          </button>
        }
      />

      <div style={{ marginBottom: 'var(--sp-5)' }}>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="upcoming">
              {t('appts.scheduledTab')} ({appointments.filter((a) => a.status === 'scheduled').length})
            </TabsTrigger>
            <TabsTrigger value="all">
              {t('appts.historyTab')} ({appointments.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {loading ? (
        <div className="grid-2">
          <div className="skeleton" style={{ height: 150, borderRadius: 'var(--radius-xl)' }} />
          <div className="skeleton" style={{ height: 150, borderRadius: 'var(--radius-xl)' }} />
        </div>
      ) : visibleAppointments.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={filter === 'upcoming' ? t('appts.emptyTitle') : t('appts.emptyAllTitle')}
          description={t('appts.emptyDesc')}
          action={
            <button type="button" className="btn btn-primary btn-md" onClick={() => setShowBooking(true)}>
              <Plus size={16} /> {t('appts.bookFirst')}
            </button>
          }
        />
      ) : (
        <div className="grid-2" style={{ gap: 'var(--sp-4)' }}>
          {visibleAppointments.map((appt) => {
            const isTelemed = appt.visit_type === 'telemedicine';
            const isCancelled = appt.status === 'cancelled';

            return (
              <div key={appt.id} className="bento-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                      <Badge variant={isTelemed ? 'emerald' : 'sky'}>
                        {isTelemed ? <Video size={12} /> : <Building2 size={12} />}
                        {isTelemed ? t('common.telemedicine') : t('common.inPerson')}
                      </Badge>
                      <Badge variant={isCancelled ? 'coral' : 'default'}>
                        {appt.status}
                      </Badge>
                    </div>
                    <h3 className="h3" style={{ margin: 0 }}>{appt.doctor_name}</h3>
                    <p className="body-sm text-muted" style={{ margin: '2px 0 0' }}>
                      {t(`spec.${appt.specialty}`, appt.specialty)}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: '0.84375rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} color="var(--accent)" /> {appt.appointment_date}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} color="var(--accent)" /> {appt.time_slot}
                  </span>
                </div>

                {appt.reason && (
                  <p className="caption" style={{ background: 'var(--bg-surface-muted)', padding: '8px 12px', borderRadius: 'var(--radius-md)' }}>
                    {appt.reason}
                  </p>
                )}

                {!isCancelled && (
                  <div style={{ display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 8, flexWrap: 'wrap' }}>
                    {isTelemed && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setTelemedicineTarget(appt)}
                      >
                        <Video size={14} /> {t('appts.joinVideo')}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCancel(appt)}
                    >
                      <XCircle size={14} /> {t('appts.cancelAppt')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AppointmentBookingModal
        isOpen={showBooking}
        onClose={() => setShowBooking(false)}
        onBooked={() => loadAppointments()}
      />

      <TelemedicineModal
        isOpen={Boolean(telemedicineTarget)}
        onClose={() => setTelemedicineTarget(null)}
        appointment={telemedicineTarget}
      />
    </div>
  );
}
