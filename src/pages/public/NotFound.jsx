import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft, Home } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { useAuth } from '../../contexts/AuthContext';
import { getDefaultRoute } from '../../lib/permissions';

export function NotFound() {
  const { user, role } = useAuth();
  const homePath = user && role ? getDefaultRoute(role) : '/';

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-app)' }}>
      <PublicNavbar />
      <main
        className="container"
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '64px 24px',
        }}
      >
        <div className="card" style={{ maxWidth: 460, width: '100%', padding: '40px 32px', textAlign: 'center' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--accent-subtle)',
              color: 'var(--accent-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <FileQuestion size={28} />
          </div>
          <div className="label" style={{ color: 'var(--accent-text)', marginBottom: 6 }}>
            Error 404
          </div>
          <h1 className="h2" style={{ marginBottom: 10 }}>
            Page Not Found
          </h1>
          <p className="body-sm text-muted" style={{ marginBottom: 24 }}>
            The portal route or record URL you requested does not exist or has moved.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to={homePath} className="btn btn-primary btn-md">
              <Home size={15} /> {user && role ? 'Go to Workspace' : 'Back to Home'}
            </Link>
            <button type="button" className="btn btn-secondary btn-md" onClick={() => window.history.back()}>
              <ArrowLeft size={15} /> Go Back
            </button>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
