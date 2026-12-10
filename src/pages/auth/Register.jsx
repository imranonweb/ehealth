import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail, Lock, User, Eye, EyeOff, ArrowRight, ShieldCheck,
  AlertCircle, MailCheck, CheckCircle2, Building2
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { ROLES } from '../../lib/permissions';
import {
  validateRequired,
  validateEmail,
  validatePhone,
  validateDateNotFuture,
  validatePassword,
} from '../../lib/validators';
import { Button } from '../../components/ui/Button';

export function Register() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    gender: '',
    dateOfBirth: '',
  });

  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState(null);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const { signUp, signInWithGoogle, resendConfirmation } = useAuth();
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleGoogleRegister = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err?.message || 'Google sign-in failed. Please try again.';
      setErrorMsg(msg);
      toastError(msg);
      setGoogleLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleResend = async () => {
    if (!unconfirmedEmail) return;
    setResending(true);
    setResendSuccess(false);
    try {
      await resendConfirmation(unconfirmedEmail);
      setResendSuccess(true);
      success('Verification email resent successfully!');
    } catch (err) {
      toastError(err?.message || 'Failed to resend confirmation email.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError =
      validateRequired(formData.fullName, 'Full name') ||
      validateEmail(formData.email) ||
      validatePhone(formData.phone, { required: false }) ||
      validateDateNotFuture(formData.dateOfBirth, 'Date of birth') ||
      validatePassword(formData.password);

    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setLoading(true);
    try {
      // Public self-registration strictly creates a PATIENT account.
      // Provider roles (Doctor, Hospital, Diagnostics) are provisioned via verified onboarding.
      const metadata = {
        role: ROLES.PATIENT,
        full_name: formData.fullName.trim(),
        phone: formData.phone.trim(),
        gender: formData.gender || null,
        date_of_birth: formData.dateOfBirth || null,
      };

      const result = await signUp(formData.email.trim(), formData.password, metadata);

      if (result?.session) {
        success('Patient account registered successfully!');
        navigate('/patient');
      } else {
        setUnconfirmedEmail(formData.email.trim());
      }
    } catch (err) {
      console.error('Registration failed:', err);
      let msg = err?.message || 'Failed to create account. Please try again.';

      if (
        msg.toLowerCase().includes('rate limit') ||
        msg.toLowerCase().includes('email rate limit exceeded') ||
        err?.status === 429
      ) {
        msg = 'Supabase email rate limit exceeded. Please wait a few minutes or disable "Confirm email" in Supabase Auth settings for testing.';
      }

      setErrorMsg(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (unconfirmedEmail) {
    return (
      <div style={{ width: '100%', maxWidth: 500 }}>
        <div
          className="card"
          style={{
            padding: '36px 32px',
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
            <MailCheck size={28} />
          </div>

          <h2 className="h2" style={{ fontSize: '1.375rem', marginBottom: 8 }}>
            Check Your Email
          </h2>
          <p className="body-sm text-muted" style={{ lineHeight: 1.6, marginBottom: 20 }}>
            We have sent a verification link to{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{unconfirmedEmail}</strong>. Please click
            the link in your email to confirm your address and activate your patient account.
          </p>

          {resendSuccess && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '10px 14px',
                backgroundColor: 'var(--color-success-bg)',
                color: 'var(--color-success)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.875rem',
                fontWeight: 600,
                marginBottom: 20,
              }}
            >
              <CheckCircle2 size={16} /> A fresh confirmation link was sent!
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link to="/login" className="btn btn-primary btn-lg w-full">
              Proceed to Sign In <ArrowRight size={16} />
            </Link>

            <Button
              type="button"
              variant="ghost"
              size="md"
              fullWidth
              isLoading={resending}
              loadingLabel="Resending email…"
              onClick={handleResend}
            >
              Did not receive it? Resend confirmation
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', maxWidth: 500 }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 'var(--radius-full)',
          background: 'var(--accent-subtle)',
          color: 'var(--accent-text)',
          fontSize: '0.75rem',
          fontWeight: 600,
          marginBottom: 12,
        }}
      >
        <ShieldCheck size={14} /> Patient Health Vault Registration
      </div>

      <h1 className="h2" style={{ marginBottom: 6 }}>{t('auth.createAccountTitle')}</h1>
      <p className="body-sm text-muted" style={{ marginBottom: 20 }}>
        {t('auth.createAccountSub')}
      </p>

      {errorMsg && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            background: 'var(--color-danger-bg)',
            color: 'var(--color-danger)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.875rem',
            marginBottom: 20,
          }}
        >
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="button"
        className="btn btn-secondary btn-lg w-full"
        onClick={handleGoogleRegister}
        disabled={googleLoading || loading}
        style={{
          marginBottom: 16,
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

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
        <span className="caption">{t('auth.orEmail')}</span>
        <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="field">
          <label htmlFor="reg-fullname" className="field-label">Full Name *</label>
          <div className="input-wrap">
            <User size={16} className="input-icon" />
            <input
              id="reg-fullname"
              className="input has-icon"
              type="text"
              name="fullName"
              placeholder="e.g. Rafiq Ahmed"
              value={formData.fullName}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="reg-email" className="field-label">Email Address *</label>
            <div className="input-wrap">
              <Mail size={16} className="input-icon" />
              <input
                id="reg-email"
                className="input has-icon"
                type="email"
                name="email"
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="reg-phone" className="field-label">Phone Number</label>
            <input
              id="reg-phone"
              className="input"
              type="tel"
              name="phone"
              placeholder="+8801711..."
              value={formData.phone}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="reg-dob" className="field-label">Date of Birth</label>
            <input
              id="reg-dob"
              className="input"
              type="date"
              name="dateOfBirth"
              max={new Date().toISOString().split('T')[0]}
              value={formData.dateOfBirth}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="field">
            <label htmlFor="reg-gender" className="field-label">Gender</label>
            <select
              id="reg-gender"
              className="select"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="reg-password" className="field-label">Password *</label>
          <div className="input-wrap">
            <Lock size={16} className="input-icon" />
            <input
              id="reg-password"
              className="input has-icon"
              type={showPw ? 'text' : 'password'}
              name="password"
              placeholder="Min 8 chars, include number & symbol"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={loading}
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: 6,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 8,
                display: 'inline-flex',
              }}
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
          loadingLabel="Creating Account…"
          style={{ marginTop: 6 }}
        >
          Create Patient Account <ArrowRight size={16} />
        </Button>
      </form>

      {/* Institutional / Provider onboarding notice */}
      <div
        style={{
          marginTop: 20,
          padding: '14px 16px',
          background: 'var(--bg-surface-muted)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          fontSize: '0.8125rem',
          color: 'var(--text-secondary)',
        }}
      >
        <Building2 size={18} color="var(--accent-text)" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 2 }}>
            Are you a Doctor, Hospital, or Diagnostic Center?
          </strong>
          Provider accounts require credential verification and cannot be self-assigned publicly.{' '}
          <Link to="/contact" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>
            Request institutional onboarding
          </Link>
          .
        </div>
      </div>

      <p style={{ textAlign: 'center', marginTop: 18, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Sign in</Link>
      </p>
    </div>
  );
}
