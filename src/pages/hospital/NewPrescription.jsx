import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { PrescriptionForm } from '../../components/forms/PrescriptionForm';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

export function HospitalNewPrescription() {
  const { profile } = useAuth();
  const [org, setOrg] = useState(profile?.organization || null);
  const [loadingOrg, setLoadingOrg] = useState(!profile?.organization);

  useEffect(() => {
    if (profile?.organization) {
      Promise.resolve().then(() => {
        setOrg(profile.organization);
        setLoadingOrg(false);
      });
      return undefined;
    }

    let active = true;
    async function loadOrg() {
      if (!profile?.id) return;
      try {
        const { data } = await supabase
          .from('organizations')
          .select('id, name')
          .eq('profile_id', profile.id)
          .maybeSingle();
        if (active && data) setOrg(data);
      } finally {
        if (active) setLoadingOrg(false);
      }
    }
    loadOrg();
    return () => { active = false; };
  }, [profile]);

  return (
    <div className="dashboard-container centered-narrow">
      <Link
        to="/hospital/prescriptions"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)', textDecoration: 'none', marginBottom: 16 }}
      >
        <ChevronLeft size={16} /> Back to Prescriptions
      </Link>

      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Issue Hospital Prescription</h1>
          <p className="page-sub">
            Create an official hospital medication and discharge prescription order.
          </p>
        </div>
      </div>

      {loadingOrg ? (
        <div className="card" style={{ padding: 'var(--sp-8)', textAlign: 'center' }}>
          <Loader2 size={24} className="spin" style={{ margin: '0 auto 10px' }} />
          <p className="body-sm text-muted">Loading hospital facility context…</p>
        </div>
      ) : (
        <PrescriptionForm
          defaultDoctorId={null}
          defaultHospitalId={org?.id || null}
          defaultHospitalName={org?.name || ''}
          redirectPath="/hospital/prescriptions"
        />
      )}
    </div>
  );
}
