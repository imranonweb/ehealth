import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { useAuth } from '../../contexts/AuthContext';
import { patientService } from '../../services/patientService';
import { ROLES } from '../../lib/permissions';
import './MainLayout.css';

export function MainLayout() {
  const { role, profile } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingConsentCount, setPendingConsentCount] = useState(0);

  useEffect(() => {
    if (role !== ROLES.PATIENT || !profile?.id) return undefined;
    let active = true;

    patientService
      .getPendingAccessRequests()
      .then((reqs) => {
        if (active) setPendingConsentCount(Array.isArray(reqs) ? reqs.length : 0);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [role, profile?.id]);

  return (
    <div className="main-layout">
      <Sidebar
        role={role}
        profile={profile}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingConsentCount={pendingConsentCount}
      />
      <div className="main-body">
        <Navbar
          role={role}
          profile={profile}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <div className="main-scroll">
          <div className="main-content">
            <ErrorBoundary compact>
              <Outlet />
            </ErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
}
