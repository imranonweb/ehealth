import { useState, useEffect } from 'react';
import { Save, Link2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { patientService } from '../../services/patientService';
import { validateRequired, validatePhone, validateDateNotFuture } from '../../lib/validators';
import { formatPatientId, getInitials } from '../../lib/utils';
import { ThemeSwitcher } from '../../components/ui/ThemeSwitcher';
import { Button } from '../../components/ui/Button';

export function PatientProfile() {
  const { profile, refreshProfile } = useAuth();
  const { success, error: toastError } = useToast();

  const [form, setForm] = useState({
    fullName: profile?.full_name || '',
    phone: profile?.phone || '',
    bloodGroup: profile?.blood_group || profile?.patient_profile?.blood_group || '',
    address: profile?.address || '',
    emergencyContact: profile?.patient_profile?.emergency_contact || '',
    allergies: profile?.patient_profile?.allergies || '',
  });
  const [loading, setLoading] = useState(false);

  const [claimForm, setClaimForm] = useState({
    healthId: '',
    phone: profile?.phone || '',
    dateOfBirth: profile?.date_of_birth || '',
  });
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (!profile) return undefined;
    const t = Promise.resolve().then(() => {
      setForm({
        fullName: profile.full_name || '',
        phone: profile.phone || '',
        bloodGroup: profile.blood_group || profile.patient_profile?.blood_group || '',
        address: profile.address || '',
        emergencyContact: profile.patient_profile?.emergency_contact || '',
        allergies: profile.patient_profile?.allergies || '',
      });
    });
    return () => { void t; };
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const valErr =
      validateRequired(form.fullName, 'Full name') ||
      validatePhone(form.phone, { required: false });

    if (valErr) {
      toastError(valErr);
      return;
    }

    setLoading(true);
    try {
      if (profile?.id) {
        await patientService.updateProfile(profile.id, {
          full_name: form.fullName.trim(),
          phone: form.phone.trim() || null,
          blood_group: form.bloodGroup || null,
          address: form.address.trim() || null,
        });

        await patientService.updatePatientProfile(profile.id, {
          emergency_contact: form.emergencyContact.trim() || null,
          blood_group: form.bloodGroup || null,
          allergies: form.allergies.trim() || null,
        });

        await refreshProfile();
        success('Profile information updated successfully.');
      }
    } catch (err) {
      console.error('Update profile error:', err);
      toastError(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimWalkIn = async (e) => {
    e.preventDefault();
    const valErr =
      validateRequired(claimForm.healthId, 'Walk-in Health ID') ||
      validatePhone(claimForm.phone, { required: true }) ||
      validateDateNotFuture(claimForm.dateOfBirth, 'Date of birth');

    if (valErr) {
      toastError(valErr);
      return;
    }

    setClaiming(true);
    try {
      await patientService.claimWalkInRecord(
        claimForm.healthId.trim(),
        claimForm.phone.trim(),
        claimForm.dateOfBirth
      );
      await refreshProfile();
      setClaimForm({ healthId: '', phone: '', dateOfBirth: '' });
      success('Walk-in medical records merged into your Health Vault successfully.');
    } catch (err) {
      toastError(err.message || 'Could not match walk-in record. Verify Health ID, phone, and date of birth.');
    } finally {
      setClaiming(false);
    }
  };

  const patientId = profile?.patient_profile?.patient_identifier || profile?.id;

  return (
    <div className="dashboard-container centered-narrow">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Personal Medical Profile</h1>
          <p className="page-sub">
            Manage your personal contact details, emergency contacts, and blood group.
          </p>
        </div>
      </div>

      {/* Profile Overview Card */}
      <div className="card" style={{ padding: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div className="avatar avatar-xl avatar-teal">
              {getInitials(profile?.full_name)}
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>{profile?.full_name || 'Patient'}</h2>
              <div style={{ fontSize: '0.84375rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Unique Health ID: <strong style={{ color: 'var(--accent-text)', letterSpacing: '0.04em' }}>{formatPatientId(patientId)}</strong>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <span className="badge badge-success">Verified Patient</span>
                <span className="badge" style={{ background: 'var(--bg-surface-muted)', color: 'var(--text-secondary)' }}>Role: Patient</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
            <span className="caption">Theme Preference</span>
            <ThemeSwitcher size="sm" showLabels />
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <div className="card" style={{ padding: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, borderBottom: '1px solid var(--border-default)', paddingBottom: 10, margin: 0 }}>
            Basic &amp; Contact Details
          </h3>

          <div className="form-row">
            <div className="field">
              <label htmlFor="patient-fullname" className="field-label">Full Name</label>
              <input
                id="patient-fullname"
                className="input"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="patient-phone" className="field-label">Phone Number</label>
              <input
                id="patient-phone"
                className="input"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="patient-email" className="field-label">Email Address (Primary)</label>
              <input
                id="patient-email"
                className="input"
                type="email"
                value={profile?.email || ''}
                disabled
              />
            </div>

            <div className="field">
              <label htmlFor="patient-blood-group" className="field-label">Blood Group</label>
              <select
                id="patient-blood-group"
                className="select"
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
              >
                <option value="">Select Blood Group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="patient-address" className="field-label">Residential Address</label>
            <input
              id="patient-address"
              className="input"
              type="text"
              placeholder="House, Road, Area, City"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <h3 style={{ fontSize: '1rem', fontWeight: 700, borderBottom: '1px solid var(--border-default)', paddingBottom: 10, margin: '12px 0 0' }}>
            Emergency &amp; Clinical Information
          </h3>

          <div className="form-row">
            <div className="field">
              <label htmlFor="patient-emergency" className="field-label">Emergency Contact</label>
              <input
                id="patient-emergency"
                className="input"
                type="text"
                placeholder="Name, Relationship & Phone Number"
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="patient-allergies" className="field-label">Known Allergies</label>
              <input
                id="patient-allergies"
                className="input"
                type="text"
                placeholder="e.g. Penicillin, Sulfa, Peanuts (or None recorded)"
                value={form.allergies}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <Button type="submit" variant="primary" size="md" isLoading={loading} loadingLabel="Saving Changes…">
              <Save size={16} /> Save Profile Changes
            </Button>
          </div>
        </form>
      </div>

      {/* Claim Walk-In Health ID Section */}
      <div className="card" style={{ padding: 'var(--sp-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 'var(--radius-md)', background: 'var(--accent-subtle)', color: 'var(--accent-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Link2 size={18} />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Claim Walk-In Medical Records</h3>
            <p className="caption" style={{ marginTop: 2 }}>
              If a clinic or lab created a temporary Health ID for you before you registered, verify all three fields below to merge those records into your account.
            </p>
          </div>
        </div>

        <form onSubmit={handleClaimWalkIn} style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="claim-health-id" className="field-label">Walk-In Health ID *</label>
              <input
                id="claim-health-id"
                className="input"
                type="text"
                placeholder="P-XXXXXXXX"
                value={claimForm.healthId}
                onChange={(e) => setClaimForm({ ...claimForm, healthId: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="claim-phone" className="field-label">Registered Phone *</label>
              <input
                id="claim-phone"
                className="input"
                type="tel"
                placeholder="+88017..."
                value={claimForm.phone}
                onChange={(e) => setClaimForm({ ...claimForm, phone: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="claim-dob" className="field-label">Date of Birth *</label>
              <input
                id="claim-dob"
                className="input"
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={claimForm.dateOfBirth}
                onChange={(e) => setClaimForm({ ...claimForm, dateOfBirth: e.target.value })}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span className="caption" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} color="var(--accent-text)" /> Requires exact match on Health ID, phone, and DOB.
            </span>
            <Button type="submit" variant="secondary" size="md" isLoading={claiming} loadingLabel="Verifying…">
              <Link2 size={15} /> Verify &amp; Claim Records
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
