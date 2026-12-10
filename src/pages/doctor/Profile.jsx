import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { validateRequired, validatePhone } from '../../lib/validators';
import { getInitials } from '../../lib/utils';
import { Button } from '../../components/ui/Button';

export function DoctorProfile() {
  const { profile, refreshProfile } = useAuth();
  const { success, error: toastError } = useToast();

  const [form, setForm] = useState({
    fullName: profile?.full_name || '',
    phone: profile?.phone || '',
    specialization: profile?.doctor_profile?.specialization || '',
    licenseNumber: profile?.doctor_profile?.license_number || '',
    qualification: profile?.doctor_profile?.qualification || '',
    bio: profile?.doctor_profile?.bio || '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profile) return undefined;
    const t = Promise.resolve().then(() => {
      setForm({
        fullName: profile.full_name || '',
        phone: profile.phone || '',
        specialization: profile.doctor_profile?.specialization || '',
        licenseNumber: profile.doctor_profile?.license_number || '',
        qualification: profile.doctor_profile?.qualification || '',
        bio: profile.doctor_profile?.bio || '',
      });
    });
    return () => { void t; };
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const valErr =
      validateRequired(form.fullName, 'Full name') ||
      validateRequired(form.specialization, 'Medical specialization') ||
      validateRequired(form.licenseNumber, 'License / BMDC number') ||
      validatePhone(form.phone, { required: false });

    if (valErr) {
      toastError(valErr);
      return;
    }

    setLoading(true);
    try {
      if (!profile?.id) throw new Error('Authenticated doctor profile not found.');

      const { error: profErr } = await supabase
        .from('profiles')
        .update({ full_name: form.fullName.trim(), phone: form.phone.trim() || null })
        .eq('id', profile.id);

      if (profErr) throw profErr;

      const { error: docErr } = await supabase
        .from('doctor_profiles')
        .upsert(
          {
            profile_id: profile.id,
            specialization: form.specialization.trim(),
            license_number: form.licenseNumber.trim(),
            qualification: form.qualification.trim() || null,
            bio: form.bio.trim() || null,
          },
          { onConflict: 'profile_id' }
        );

      if (docErr) throw docErr;

      await refreshProfile();
      success('Doctor profile updated successfully.');
    } catch (err) {
      console.error('Failed to update doctor profile:', err);
      toastError(err?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container centered-narrow">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Doctor Practitioner Profile</h1>
          <p className="page-sub">
            Manage your medical credentials, specialization, and chamber contact details.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
          <div className="avatar avatar-xl avatar-blue" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
            {getInitials(profile?.full_name)}
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>{profile?.full_name || 'Doctor'}</h2>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: 4 }}>
              License / BMDC: <strong style={{ color: 'var(--text-primary)' }}>{form.licenseNumber || 'Verified'}</strong> · {form.specialization || 'Clinical Specialist'}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <span className="badge badge-success">Registered Practitioner</span>
              <span className="badge" style={{ background: 'var(--bg-surface-sunken)', color: 'var(--text-secondary)' }}>Role: Doctor</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 'var(--sp-6)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="form-row">
            <div className="field">
              <label htmlFor="doc-fullname" className="field-label">Full Name &amp; Title</label>
              <input
                id="doc-fullname"
                className="input"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="doc-phone" className="field-label">Phone Number</label>
              <input
                id="doc-phone"
                className="input"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="doc-spec" className="field-label">Medical Specialization</label>
              <input
                id="doc-spec"
                className="input"
                type="text"
                placeholder="e.g. Cardiology, Pediatrics"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="doc-license" className="field-label">Registration / License Number</label>
              <input
                id="doc-license"
                className="input"
                type="text"
                value={form.licenseNumber}
                onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="doc-qual" className="field-label">Academic Degrees &amp; Qualifications</label>
            <input
              id="doc-qual"
              className="input"
              type="text"
              placeholder="e.g. MBBS, FCPS (Medicine), MD"
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="doc-bio" className="field-label">Professional Biography</label>
            <textarea
              id="doc-bio"
              className="textarea"
              placeholder="Summary of experience, clinical interests, chamber hours..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              style={{ minHeight: 90 }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <Button type="submit" variant="primary" size="md" isLoading={loading} loadingLabel="Updating…">
              <Save size={16} /> Save Doctor Profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
