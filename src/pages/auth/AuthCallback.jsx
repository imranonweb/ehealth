import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Activity, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getDefaultRoute } from '../../lib/permissions';

export function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    async function handleCallback() {
      const errorDesc = searchParams.get('error_description') || searchParams.get('error');
      if (errorDesc) {
        setError(errorDesc);
        return;
      }

      const code = searchParams.get('code');
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const accessToken = hashParams.get('access_token');
      const hashError = hashParams.get('error_description') || hashParams.get('error');

      if (hashError) {
        setError(hashError);
        return;
      }

      try {
        let activeSession = null;
        if (code) {
          const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            setError(exchangeError.message || 'Authentication failed. The link may have expired.');
            return;
          }
          activeSession = exchangeData?.session || null;
        } else if (accessToken) {
          // Implicit flow already established session via detectSessionInUrl
          const { data: { session }, error: sessErr } = await supabase.auth.getSession();
          if (sessErr || !session) {
            setError(sessErr?.message || 'Unable to verify authentication session.');
            return;
          }
          activeSession = session;
        } else {
          setError('No verification code found in the link. Please try signing in again.');
          return;
        }

        if (!activeSession) {
          const { data: { session } } = await supabase.auth.getSession();
          activeSession = session;
        }

        const provider = activeSession?.user?.app_metadata?.provider;
        if (provider && provider !== 'email' && activeSession?.user?.id) {
          // OAuth sign-in (e.g. Google): keep session active and route directly to portal
          const { data: prof } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', activeSession.user.id)
            .maybeSingle();

          const userRole = prof?.role || 'patient';
          navigate(getDefaultRoute(userRole), { replace: true });
          return;
        }

        // Email confirmation link: sign out and let user sign in deliberately on /login
        await supabase.auth.signOut();

        navigate('/login', {
          replace: true,
          state: { verified: true },
        });
      } catch (err) {
        setError(err?.message || 'An unexpected error occurred during verification.');
      }
    }

    handleCallback();
  }, [navigate, searchParams]);

  if (error) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-app)',
          padding: '24px',
        }}
      >
        <div
          className="card"
          style={{
            width: '100%',
            maxWidth: 440,
            padding: '40px 36px',
            textAlign: 'center',
            boxShadow: 'var(--shadow-md)',
            border: '1px solid var(--border-default)',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--color-danger-bg)',
              color: 'var(--color-danger)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
            }}
          >
            <AlertCircle size={28} />
          </div>
          <h1 className="h2" style={{ fontSize: '1.25rem', marginBottom: 10 }}>
            Verification Failed
          </h1>
          <p className="body-sm text-muted" style={{ lineHeight: 1.6, marginBottom: 28 }}>
            {error}
          </p>
          <Link to="/login" className="btn btn-primary btn-lg w-full">
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-app)',
        padding: '24px',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 440,
          padding: '40px 36px',
          textAlign: 'center',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border-default)',
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 'var(--radius-lg)',
            backgroundColor: 'var(--color-teal-bg)',
            color: 'var(--accent-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}
        >
          <Activity size={28} />
        </div>
        <h1 className="h2" style={{ fontSize: '1.25rem', marginBottom: 10 }}>
          Verifying Your Email
        </h1>
        <p className="body-sm text-muted" style={{ lineHeight: 1.6, marginBottom: 24 }}>
          Please wait while we confirm your email address…
        </p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Loader2 size={28} color="var(--accent)" className="spin" />
        </div>
      </div>
    </div>
  );
}
