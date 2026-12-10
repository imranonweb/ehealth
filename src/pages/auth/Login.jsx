import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, MailCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { canAccessRoute, getDefaultRoute } from '../../lib/permissions';
import { Button } from '../../components/ui/Button';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const { signIn, signInWithGoogle, resendConfirmation } = useAuth();
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err?.message || 'Google sign-in failed. Please ensure Google OAuth is enabled.';
      setErrorMsg(msg);
      toastError(msg);
      setGoogleLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toastError('Please enter your email address first.');
      return;
    }
    setResending(true);
    setResendSuccess(false);
    try {
      await resendConfirmation(email.trim());
      setResendSuccess(true);
      success('Verification email resent! Check your inbox.');
    } catch (err) {
      toastError(err?.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsUnconfirmed(false);
    setResendSuccess(false);
    setLoading(true);

    try {
      const data = await signIn(email.trim(), password);
      success('Logged in successfully!');
      
      const userRole = data?.role || 'patient';
      const destination = location.state?.from?.pathname;
      if (destination && canAccessRoute(userRole, destination)) {
        navigate(destination, { replace: true });
      } else {
        navigate(getDefaultRoute(userRole), { replace: true });
      }
    } catch (err) {
      console.error('Sign in failed:', err);
      const msg = err?.message || 'Invalid email or password. Please try again.';
      setErrorMsg(msg);
      
      if (msg.toLowerCase().includes('email not confirmed') || msg.toLowerCase().includes('not confirmed')) {
        setIsUnconfirmed(true);
      }
      
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <h1 className="h2" style={{ marginBottom: 6 }}>{t('auth.welcomeBack')}</h1>
      <p className="body-sm text-muted" style={{ marginBottom: 22 }}>{t('auth.signInSub')}</p>

      {location.state?.verified && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 16px',
          background: 'var(--color-success-bg)',
          color: 'var(--color-success)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.875rem',
          fontWeight: 600,
          marginBottom: 20,
          border: '1px solid var(--color-success)',
        }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <span>Email verified successfully! You can now sign in.</span>
        </div>
      )}

      {errorMsg && (
        <div style={{
          padding: '14px 16px',
          background: isUnconfirmed ? 'var(--color-warning-bg)' : 'var(--color-danger-bg)',
          color: isUnconfirmed ? 'var(--color-warning)' : 'var(--color-danger)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.875rem',
          marginBottom: 20,
          border: `1px solid ${isUnconfirmed ? 'var(--color-warning)' : 'transparent'}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            {isUnconfirmed ? <MailCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} /> : <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />}
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{errorMsg}</div>
              {isUnconfirmed && (
                <div style={{ marginTop: 8 }}>
                  <p style={{ fontSize: '0.8125rem', marginBottom: 8, color: 'var(--text-secondary)' }}>
                    Your email has not been activated yet. Please click the link sent to your inbox, or request a new confirmation link:
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleResend}
                    disabled={resending}
                    style={{ fontWeight: 600 }}
                  >
                    {resending ? 'Sending link…' : 'Resend Confirmation Email'}
                  </button>
                  {resendSuccess && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-success)', marginLeft: 10, fontWeight: 600 }}>
                      ✓ Email sent!
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Google OAuth Button */}
      <button
        type="button"
        className="btn btn-secondary btn-lg w-full"
        onClick={handleGoogleLogin}
        disabled={googleLoading || loading}
        style={{
          marginBottom: 18,
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
        </svg>
        {googleLoading ? t('common.loading') : t('auth.continueWithGoogle')}
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
        <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
        <span className="caption">{t('auth.orEmail')}</span>
        <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="field">
          <label className="field-label">{t('auth.emailLabel')}</label>
          <div className="input-wrap">
            <Mail size={16} className="input-icon" />
            <input
              className="input has-icon"
              type="email"
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>
        </div>

        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="field-label">{t('auth.passwordLabel')}</label>
            <Link to="/forgot-password" style={{ fontSize: '0.8125rem', color: 'var(--accent)', fontWeight: 500 }}>
              {t('auth.forgotPw')}
            </Link>
          </div>
          <div className="input-wrap">
            <Lock size={16} className="input-icon" />
            <input
              className="input has-icon"
              type={showPw ? 'text' : 'password'}
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              style={{ paddingRight: 40 }}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 8, display: 'inline-flex' }}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={loading}
          loadingLabel="Signing In…"
          style={{ marginTop: 8 }}
        >
          {t('auth.signInBtn')} <ArrowRight size={16} />
        </Button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 22, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        {t('auth.noAccount')}{' '}
        <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>{t('auth.createOne')}</Link>
      </p>
    </div>
  );
}
