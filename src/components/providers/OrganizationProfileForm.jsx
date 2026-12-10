import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { validateRequired, validatePhone } from '../../lib/validators';
import { getInitials } from '../../lib/utils';
import { Button } from '../ui/Button';

export function OrganizationProfileForm({
  pageTitle,
  pageSubtitle,
  roleLabel,
  nameLabel,
  addressLabel,
  saveLabel,
  avatarClass = 'avatar-teal',
  IconComponent,
}) {
  const { profile, refreshProfile } = useAuth();
  const { success, error: toastError } = useToast();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    licenseNumber: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadOrg() {
      if (!profile?.id) return;
      const org = profile.organization;
      if (org) {
        if (active) {
          setForm({
            name: org.name || profile.full_name || '',
            phone: org.phone || profile.phone || '',
            address: org.address || '',
            licenseNumber: org.license_number || '',
          });
        }
        return;
      }

      const { data: fetchedOrg } = await supabase
        .from('organizations')
        .select('*')
        .eq('profile_id', profile.id)
        .maybeSingle();

      if (active && fetchedOrg) {
        setForm({
          name: fetchedOrg.name || profile.full_name || '',
          phone: fetchedOrg.phone || profile.phone || '',
          address: fetchedOrg.address || '',
          licenseNumber: fetchedOrg.license_number || '',
        });
      }
    }
    loadOrg();
    return () => {
      active = false;
    };
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const valErr =
      validateRequired(form.name, nameLabel) ||
      validateRequired(form.licenseNumber, 'License number') ||
      validatePhone(form.phone, { required: false });

    if (valErr) {
      toastError(valErr);
      return;
    }

    setLoading(true);
    try {
      if (!profile?.id) throw new Error('Authenticated profile not found');

      const { error: orgErr } = await supabase
        .from('organizations')
        .update({
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          license_number: form.licenseNumber.trim(),
        })
        .eq('profile_id', profile.id);

      if (orgErr) throw orgErr;

      const { error: profErr } = await supabase
        .from('profiles')
        .update({ full_name: form.name.trim(), phone: form.phone.trim() || null })
        .eq('id', profile.id);

      if (profErr) throw profErr;

      await refreshProfile();
      success(`${roleLabel} profile updated successfully.`);
    } catch (err) {
      console.error('Update failed:', err);
      toastError(err?.message || `Failed to update ${roleLabel.toLowerCase()} profile`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container centered-narrow">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-sub">{pageSubtitle}</p>
        </div>
      </div>

      <div className="card" style={{ padding: 'var(--sp-8)' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginBottom: 28,
            paddingBottom: 20,
            borderBottom: '1px solid var(--border-default)',
          }}
        >
          <div className={`avatar avatar-lg ${avatarClass}`}>
            {getInitials(form.name || profile?.full_name)}
          </div>
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {form.name || profile?.full_name || roleLabel}
            </div>
            <div
              style={{
                fontSize: '0.875rem',
                color: 'var(--accent-text)',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginTop: 2,
              }}
            >
              {IconComponent && <IconComponent size={14} />}
              <span>{roleLabel}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
              {profile?.email}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label htmlFor="org-name" className="field-label">{nameLabel}</label>
            <input
              id="org-name"
              className="input"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="org-phone" className="field-label">Primary Contact Phone</label>
              <input
                id="org-phone"
                className="input"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="org-license" className="field-label">Ministry / Authority License No.</label>
              <input
                id="org-license"
                className="input"
                type="text"
                value={form.licenseNumber}
                onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="org-address" className="field-label">{addressLabel}</label>
            <input
              id="org-address"
              className="input"
              type="text"
              placeholder="Road, Area, City"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={loading}
              loadingLabel="Updating…"
            >
              <Save size={16} /> {saveLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
