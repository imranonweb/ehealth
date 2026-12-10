import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Video, Building2, CheckCircle2, ArrowRight } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { CURATED_DOCTORS, appointmentService } from '../../services/appointmentService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

const TIME_SLOTS = ['09:30 AM', '11:00 AM', '02:30 PM', '04:30 PM', '07:00 PM'];

function getDefaultDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export function AppointmentBookingModal({
  isOpen,
  onClose,
  initialDoctor = null,
  initialSpecialty = '',
  initialMode = 'telemedicine',
  initialDate = '',
  onBooked,
}) {
  const { profile, user } = useAuth();
  const { success, error: toastError } = useToast();

  const [doctors, setDoctors] = useState(CURATED_DOCTORS);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [visitType, setVisitType] = useState(initialMode || 'telemedicine');
  const [appointmentDate, setAppointmentDate] = useState(initialDate || getDefaultDate());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookedRecord, setBookedRecord] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    appointmentService.listDoctors().then((list) => {
      if (!active) return;
      const pool = list.length > 0 ? list : CURATED_DOCTORS;
      setDoctors(pool);

      const matched =
        (initialDoctor && pool.find((d) => d.id === initialDoctor.id || d.name === initialDoctor.name)) ||
        (initialSpecialty && initialSpecialty !== 'All' && pool.find((d) => d.specialty === initialSpecialty)) ||
        pool[0];

      setSelectedDoctorId(matched?.id || '');
      if (initialDoctor) {
        if (initialDoctor.telemedicineSupported && !initialDoctor.inPersonSupported) {
          setVisitType('telemedicine');
        } else if (!initialDoctor.telemedicineSupported && initialDoctor.inPersonSupported) {
          setVisitType('in_person');
        } else {
          setVisitType(initialMode || 'telemedicine');
        }
      } else {
        setVisitType(initialMode || 'telemedicine');
      }
      setAppointmentDate(initialDate || getDefaultDate());
      setBookedRecord(null);
      setReason('');
    });
    return () => {
      active = false;
    };
  }, [isOpen, initialDoctor, initialSpecialty, initialMode, initialDate]);

  const activeDoctor = doctors.find((d) => d.id === selectedDoctorId) || doctors[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeDoctor) return;
    setSubmitting(true);
    try {
      const patientId = profile?.id || user?.id || 'guest';
      const created = await appointmentService.bookAppointment({
        patientId,
        doctorId: activeDoctor.doctorProfileId || null,
        doctorName: activeDoctor.name,
        specialty: activeDoctor.specialty,
        appointmentDate,
        timeSlot,
        visitType,
        reason,
      });
      setBookedRecord(created);
      success(`Appointment scheduled with ${activeDoctor.name}`);
      onBooked?.(created);
    } catch (err) {
      toastError(err?.message || 'Unable to complete appointment booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={bookedRecord ? 'Appointment Confirmed' : 'Book Clinical Consultation'}
      size="md"
    >
      {bookedRecord ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '8px 0' }}>
          <div
            style={{
              padding: 20,
              borderRadius: 'var(--radius-lg)',
              background: 'var(--gradient-soft-teal)',
              border: '1px solid var(--glass-border)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius-full)',
                background: 'var(--color-success-bg)',
                color: 'var(--color-success)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
              }}
            >
              <CheckCircle2 size={26} />
            </div>
            <h3 style={{ fontSize: '1.0625rem', marginBottom: 4 }}>{bookedRecord.doctor_name}</h3>
            <p className="body-sm text-muted" style={{ marginBottom: 10 }}>
              {bookedRecord.specialty} · {bookedRecord.visit_type === 'telemedicine' ? 'Telemedicine Video' : 'In-Person Visit'}
            </p>
            <div style={{ display: 'inline-flex', gap: 14, fontSize: '0.84375rem', fontWeight: 600 }}>
              <span>{bookedRecord.appointment_date}</span>
              <span>•</span>
              <span>{bookedRecord.time_slot}</span>
            </div>
          </div>

          {!user && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-muted)',
                fontSize: '0.8125rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              Sign in or register as a patient to sync this booking permanently with your Health Vault and prescriptions.
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {bookedRecord.visit_type === 'telemedicine' && bookedRecord.meeting_url && (
              <a
                href={bookedRecord.meeting_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-md"
                style={{ flex: 1 }}
              >
                <Video size={16} /> Open Video Room
              </a>
            )}
            {user ? (
              <Link to="/patient/appointments" onClick={onClose} className="btn btn-secondary btn-md" style={{ flex: 1 }}>
                View My Appointments <ArrowRight size={15} />
              </Link>
            ) : (
              <Link to="/register" onClick={onClose} className="btn btn-secondary btn-md" style={{ flex: 1 }}>
                Save in Patient Account <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label className="field-label" htmlFor="booking-doctor">Specialist</label>
            <select
              id="booking-doctor"
              className="select"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              required
            >
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} — {doc.specialty} (৳{doc.feeBdt})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <span className="field-label">Consultation Mode</span>
            <div className="grid-2" style={{ gap: 10 }}>
              <button
                type="button"
                className={`btn btn-md ${visitType === 'telemedicine' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setVisitType('telemedicine')}
                disabled={activeDoctor && !activeDoctor.telemedicineSupported}
              >
                <Video size={16} /> Telemedicine Video
              </button>
              <button
                type="button"
                className={`btn btn-md ${visitType === 'in_person' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setVisitType('in_person')}
                disabled={activeDoctor && !activeDoctor.inPersonSupported}
              >
                <Building2 size={16} /> In-Person Visit
              </button>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label" htmlFor="booking-date">
                <Calendar size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Date
              </label>
              <input
                id="booking-date"
                type="date"
                className="input"
                min={new Date().toISOString().split('T')[0]}
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="booking-slot">
                <Clock size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Time Slot
              </label>
              <select
                id="booking-slot"
                className="select"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="booking-reason">Symptoms or Reason (optional)</label>
            <textarea
              id="booking-reason"
              className="textarea"
              rows={2}
              maxLength={300}
              placeholder="e.g. Follow-up blood pressure check or prescription review"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting} loadingLabel="Scheduling…">
              Confirm Booking
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
