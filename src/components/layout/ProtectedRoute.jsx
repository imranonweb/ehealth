import { Navigate, useLocation } from 'react-router-dom';
import { AlertCircle, RefreshCw, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { canAccessRoute, getDefaultRoute } from '../../lib/permissions';
import { AppLoadingScreen } from './AppLoadingScreen';

/**
 * Route guard that checks auth state and role permissions.
 */
export function ProtectedRoute({ children, allowedRoles }) {
  const { user, role, loading, profileError, refreshProfile, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AppLoadingScreen message="Loading your workspace…" />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  /* Authenticated session exists, but profile/role could not be fetched */
  if (!role) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--bg-app)' }}>
        <div className="card" style={{ maxWidth: 440, width: '100%', padding: 32, textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--color-warning-bg)', color: 'var(--color-warning)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <AlertCircle size={24} />
          </div>
          <h2 className="h3" style={{ marginBottom: 8 }}>Profile Unavailable</h2>
          <p className="body-sm text-muted" style={{ marginBottom: 20 }}>
            {profileError || 'We could not load your E-Health profile. Please retry or sign in again.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-md" onClick={refreshProfile}>
              <RefreshCw size={15} /> Retry
            </button>
            <button type="button" className="btn btn-secondary btn-md" onClick={signOut}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRoute(role)} replace />;
  }

  if (!canAccessRoute(role, location.pathname)) {
    return <Navigate to={getDefaultRoute(role)} replace />;
  }

  return children;
}

/**
 * Route guard that redirects authenticated users away from auth pages.
 */
export function PublicOnlyRoute({ children }) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return <AppLoadingScreen message="Checking authentication…" />;
  }

  if (user && role) {
    return <Navigate to={getDefaultRoute(role)} replace />;
  }

  return children;
}
