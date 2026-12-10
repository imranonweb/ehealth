import { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Save, Loader2, AlertCircle, ShieldAlert } from 'lucide-react';
import { PatientSearch } from './PatientSearch';
import { MedicationRows } from './MedicationRows';
import { FileUpload } from '../ui/FileUpload';
import { Button } from '../ui/Button';
import { prescriptionService } from '../../services/prescriptionService';
import { storageService } from '../../services/storageService';
import { searchService } from '../../services/searchService';
import { useToast } from '../../contexts/ToastContext';

export function PrescriptionForm({
  defaultDoctorId,
  defaultHospitalId,
  defaultHospitalName = '',
  initialPatient,
  onSuccess,
  redirectPath = '/doctor/prescriptions',
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlPatientId = searchParams.get('patientId');
  const urlVisitId = searchParams.get('visitId');
  const { success, error: toastError } = useToast();

  const [selectedPatient, setSelectedPatient] = useState(location.state?.patient || initialPatient || null);
  const [loadingPatient, setLoadingPatient] = useState(Boolean(urlPatientId && !location.state?.patient && !initialPatient));
  const [diagnosis, setDiagnosis] = useState('');
  const [prescriptionDate, setPrescriptionDate] = useState(new Date().toISOString().split('T')[0]);
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [instructions, setInstructions] = useState('');
  const [medications, setMedications] = useState([
    { name: '', dosage: '', frequency: 'Once daily', duration: '7 days', instructions: '' }
  ]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  // Auto-fetch patient if passed in URL query param
  useEffect(() => {
    if (!urlPatientId || selectedPatient) return undefined;
    let cancelled = false;

    searchService.getPatientById(urlPatientId)
      .then((p) => {
        if (!cancelled && p) setSelectedPatient(p);
      })
      .catch((err) => {
        console.error('Failed to pre-populate patient:', err);
      })
      .finally(() => {
        if (!cancelled) setLoadingPatient(false);
      });

    return () => {
      cancelled = true;
    };
  }, [urlPatientId, selectedPatient]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedPatient) {
      toastError('Please select a patient before saving the prescription.');
      return;
    }

    if (!diagnosis.trim()) {
      toastError('Please enter the primary diagnosis or chief complaint.');
      return;
    }

    // Filter valid meds
    const validMeds = medications.filter((m) => m.name.trim() !== '');
    if (validMeds.length === 0 && !file) {
      toastError('Please add at least one medication or upload a prescription document.');
      return;
    }

    setLoading(true);
    let uploadedPath = null;

    try {
      // Handle optional file attachment
      if (file) {
        setUploading(true);
        const uploadResult = await storageService.uploadFile(file, selectedPatient.id, 'prescriptions', defaultHospitalId);
        uploadedPath = uploadResult.path;
        setUploading(false);
      }

      const payload = {
        patient_id: selectedPatient.id,
        doctor_id: defaultDoctorId,
        hospital_id: defaultHospitalId,
        hospital_name: defaultHospitalName,
        visit_id: urlVisitId || null,
        prescription_date: prescriptionDate,
        diagnosis: diagnosis.trim(),
        clinical_notes: clinicalNotes.trim(),
        instructions: instructions.trim(),
        medications: validMeds,
        document_path: uploadedPath,
        file_meta: file ? { name: file.name, type: file.type, size: file.size } : null,
      };

      const result = await prescriptionService.createPrescription(payload);
      success('Prescription issued successfully and added to patient record.');

      if (onSuccess) {
        onSuccess(result);
      } else {
        navigate(redirectPath);
      }
    } catch (err) {
      if (uploadedPath) {
        storageService.deleteFile(uploadedPath).catch(() => {});
      }
      console.error('Failed to create prescription:', err);
      toastError(err.message || 'Failed to create prescription');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. Patient Lookup */}
      <div className="card" style={{ padding: 'var(--sp-6)' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 14 }}>
          1. Select Patient
        </h3>
        {loadingPatient ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            <Loader2 size={16} className="spin" /> Loading patient details…
          </div>
        ) : (
          <>
            <PatientSearch
              selectedPatient={selectedPatient}
              onSelectPatient={setSelectedPatient}
              onClear={() => {
                setSelectedPatient(null);
                setSearchParams({}, { replace: true });
              }}
            />
            {selectedPatient?.allergies && selectedPatient.allergies.toLowerCase() !== 'no known allergies' && (
              <div
                role="alert"
                style={{
                  marginTop: 12,
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-danger-bg)',
                  border: '1px solid rgba(220, 38, 38, 0.25)',
                  color: 'var(--color-danger)',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <ShieldAlert size={16} style={{ flexShrink: 0 }} />
                <span>Recorded Allergies: {selectedPatient.allergies}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* 2. Clinical Diagnosis & Date */}
      <div className="card" style={{ padding: 'var(--sp-6)' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 14 }}>
          2. Clinical Diagnosis & Date
        </h3>
        <div className="form-row">
          <div className="field">
            <label className="field-label">Primary Diagnosis / Chief Complaint *</label>
            <input
              className="input"
              type="text"
              placeholder="e.g. Acute Pharyngitis, Type 2 Diabetes"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="field-label">Prescription Date *</label>
            <input
              className="input"
              type="date"
              value={prescriptionDate}
              onChange={(e) => setPrescriptionDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field" style={{ marginTop: 12 }}>
          <label className="field-label">Clinical Notes / Examination Findings</label>
          <textarea
            className="textarea"
            placeholder="Key clinical observations, vitals, or investigation review..."
            value={clinicalNotes}
            onChange={(e) => setClinicalNotes(e.target.value)}
            style={{ minHeight: 80 }}
          />
        </div>
      </div>

      {/* 3. Structured Medications */}
      <div className="card" style={{ padding: 'var(--sp-6)' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 14 }}>
          3. Medications & Schedule
        </h3>
        <MedicationRows
          medications={medications}
          onChange={setMedications}
        />
      </div>

      {/* 4. Advice & Document Attachment */}
      <div className="card" style={{ padding: 'var(--sp-6)' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 14 }}>
          4. Patient Instructions & Document (Optional)
        </h3>
        
        <div className="field" style={{ marginBottom: 16 }}>
          <label className="field-label">General Advice / Follow-up Instructions</label>
          <textarea
            className="textarea"
            placeholder="Dietary precautions, lifestyle advice, next follow-up in X weeks..."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            style={{ minHeight: 70 }}
          />
        </div>

        <div className="field">
          <label className="field-label">Attach Scanned Paper Prescription (Optional)</label>
          <FileUpload
            file={file}
            onFileSelect={setFile}
            onRemove={() => setFile(null)}
            uploading={uploading}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          {!selectedPatient && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8125rem', color: 'var(--color-warning)', fontWeight: 500 }}>
              <AlertCircle size={15} /> Please select a patient in Step 1 to issue prescription.
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => navigate(-1)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={loading || !selectedPatient}
            isLoading={loading}
            loadingLabel="Issuing Prescription…"
            title={!selectedPatient ? 'Please select a patient first' : 'Save and issue prescription'}
          >
            <Save size={16} /> Save & Issue Prescription
          </Button>
        </div>
      </div>
    </form>
  );
}

