import { useState } from 'react';
import { Video, Mic, MicOff, Camera, CameraOff, ShieldCheck, ExternalLink } from 'lucide-react';
import { Modal } from '../ui/Modal';

export function TelemedicineModal({ isOpen, onClose, appointment }) {
  const [micReady, setMicReady] = useState(true);
  const [camReady, setCamReady] = useState(true);

  if (!appointment) return null;

  const meetingUrl =
    appointment.meeting_url ||
    `https://meet.jit.si/ehealth-consult-${appointment.id || 'session'}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Telemedicine Video Consultation" size="md">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            padding: 20,
            borderRadius: 'var(--radius-lg)',
            background: 'var(--gradient-medical)',
            border: '1px solid var(--border-default)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
            <div>
              <span className="badge badge-primary" style={{ marginBottom: 6 }}>
                <Video size={12} /> Encrypted Video Room
              </span>
              <h3 style={{ fontSize: '1.0625rem', margin: 0 }}>{appointment.doctor_name}</h3>
              <p className="body-sm text-muted" style={{ margin: '2px 0 0' }}>
                {appointment.specialty} · {appointment.appointment_date} at {appointment.time_slot}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
            <button
              type="button"
              onClick={() => setMicReady((v) => !v)}
              className={`btn btn-sm ${micReady ? 'btn-secondary' : 'btn-outline'}`}
              aria-pressed={micReady}
            >
              {micReady ? <Mic size={15} color="var(--color-success)" /> : <MicOff size={15} />}
              {micReady ? 'Microphone Ready' : 'Microphone Muted'}
            </button>
            <button
              type="button"
              onClick={() => setCamReady((v) => !v)}
              className={`btn btn-sm ${camReady ? 'btn-secondary' : 'btn-outline'}`}
              aria-pressed={camReady}
            >
              {camReady ? <Camera size={15} color="var(--color-success)" /> : <CameraOff size={15} />}
              {camReady ? 'Camera Ready' : 'Camera Off'}
            </button>
          </div>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-surface-muted)',
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.55,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            <ShieldCheck size={15} color="var(--accent)" /> Pre-Call Checklist
          </div>
          Keep your latest prescriptions, lab findings, and blood pressure reading ready. Your physician will only access records you have approved.
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary btn-md" onClick={onClose}>
            Close
          </button>
          <a
            href={meetingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-md"
          >
            <ExternalLink size={15} /> Join Video Consultation
          </a>
        </div>
      </div>
    </Modal>
  );
}
