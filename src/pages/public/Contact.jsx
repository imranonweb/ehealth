import { useState, useEffect } from 'react';
import { MapPin, Send, CheckCircle2, ShieldCheck, Clock, Headphones, MessageSquareText } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { validateRequired, validateEmail } from '../../lib/validators';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/shadcn/Badge';
import { useLanguage } from '../../contexts/LanguageContext';

function createInquiryId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return undefined;
}

export function Contact() {
  const { user, profile } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submittedData, setSubmittedData] = useState(null);
  const [loading, setLoading] = useState(false);
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    const prefillName = profile?.full_name || '';
    const prefillEmail = profile?.email || user?.email || '';
    if (!prefillName && !prefillEmail) return;

    Promise.resolve().then(() => {
      setForm((prev) => ({
        ...prev,
        name: prev.name || prefillName,
        email: prev.email || prefillEmail,
      }));
    });
  }, [profile?.full_name, profile?.email, user?.email]);

  const quickTopics = [
    t('contact.topic1'),
    t('contact.topic2'),
    t('contact.topic3'),
    t('contact.topic4'),
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedSubject = form.subject.trim();
    const trimmedMessage = form.message.trim();

    const valErr =
      validateRequired(trimmedName, t('contact.nameLabel')) ||
      validateEmail(trimmedEmail) ||
      validateRequired(trimmedSubject, t('contact.subjectLabel')) ||
      validateRequired(trimmedMessage, t('contact.messageLabel'));

    if (valErr) {
      toastError(valErr);
      return;
    }

    if (trimmedName.length < 2 || trimmedSubject.length < 2 || trimmedMessage.length < 5) {
      toastError(t('contact.validationShort'));
      return;
    }

    setLoading(true);
    try {
      const inquiryId = createInquiryId();
      const row = {
        ...(inquiryId ? { id: inquiryId } : {}),
        name: trimmedName,
        email: trimmedEmail,
        subject: trimmedSubject,
        message: trimmedMessage,
      };

      const { error } = await supabase.from('contact_inquiries').insert([row]);
      if (error) throw error;

      let emailNotified = false;
      let emailError = null;
      if (inquiryId) {
        try {
          const { data: fnData, error: fnError } = await supabase.functions.invoke('contact-inquiry', {
            body: { inquiryId },
          });
          if (!fnError && fnData?.notified) {
            emailNotified = true;
          } else if (fnError) {
            if (fnError?.context && typeof fnError.context.clone === 'function') {
              try {
                const payload = await fnError.context.clone().json();
                emailError = payload?.error || payload?.message || fnError.message;
              } catch {
                emailError = fnError.message;
              }
            } else {
              emailError = fnError.message;
            }
          }
        } catch (notifyErr) {
          // Non-blocking: inquiry is already persisted safely in Supabase
          emailError = notifyErr?.message || 'Notification unavailable';
          console.warn('Inquiry notification dispatch skipped:', notifyErr);
        }
      }

      setSubmittedData({
        name: trimmedName,
        email: trimmedEmail,
        subject: trimmedSubject,
        emailNotified,
        emailError,
      });
      success(t('contact.toastSuccess'));
    } catch (err) {
      console.error('Contact inquiry failed:', err);
      toastError(err?.message || t('contact.toastError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: 'var(--bg-app)', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />

      <main style={{
        flex: 1,
        background: 'radial-gradient(circle at 15% 10%, rgba(5,150,105,0.08), transparent 40%), radial-gradient(circle at 85% 15%, rgba(2,132,199,0.06), transparent 40%)',
      }}>
        <div className="container" style={{ padding: 'clamp(40px, 6vw, 72px) var(--sp-5)' }}>
          {/* Hero Heading */}
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto clamp(32px, 5vw, 52px)' }}>
            <Badge variant="emerald" style={{ marginBottom: 14 }}>
              <Headphones size={13} style={{ marginRight: 6 }} />
              {t('contact.eyebrow')}
            </Badge>
            <h1 className="h1" style={{ margin: '0 0 14px', fontSize: 'clamp(1.85rem, 4vw, 2.65rem)' }}>
              {t('contact.title')}
            </h1>
            <p className="page-sub" style={{ fontSize: '1.03125rem', lineHeight: 1.65 }}>
              {t('contact.lead')}
            </p>
          </div>

          <div className="grid-2" style={{ gap: 'var(--sp-6)', maxWidth: 1040, margin: '0 auto', alignItems: 'start' }}>
            {/* Left Bento Info Stack */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <div
                className="card"
                style={{
                  padding: 'var(--sp-6)',
                  borderRadius: 'var(--radius-xl)',
                  backgroundColor: 'var(--md-surface-container-low)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--accent-subtle)', color: 'var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      {t('contact.locationTitle')}
                    </h3>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      {t('contact.locationOrg')} · {t('contact.locationCity')}
                    </span>
                  </div>
                </div>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--accent-text)',
                  backgroundColor: 'var(--accent-subtle)',
                  padding: '5px 12px',
                  borderRadius: 'var(--radius-full)',
                }}>
                  <Clock size={13} /> {t('contact.hoursNote')}
                </div>
              </div>

              <div
                className="card"
                style={{
                  padding: 'var(--sp-6)',
                  borderRadius: 'var(--radius-xl)',
                  backgroundColor: 'var(--md-surface-container-low)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--color-blue-bg)', color: 'var(--color-blue)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <MessageSquareText size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      {t('contact.supportTitle')}
                    </h3>
                    <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.8125rem' }}>
                      {t('contact.supportSub')}
                    </span>
                  </div>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 12px' }}>
                  {t('contact.supportNote')}
                </p>
                <Badge variant="sky">{t('contact.responseBadge')}</Badge>
              </div>

              <div
                className="card"
                style={{
                  padding: 'var(--sp-6)',
                  borderRadius: 'var(--radius-xl)',
                  backgroundColor: 'var(--md-surface-container-low)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <ShieldCheck size={19} color="var(--accent)" />
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    {t('contact.securityTitle')}
                  </h3>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                  {t('contact.securityDesc')}
                </p>
              </div>
            </div>

            {/* Right Elevated Form Card */}
            <div
              className="card"
              style={{
                padding: 'clamp(24px, 4vw, 36px)',
                borderRadius: 'var(--radius-xl)',
                backgroundColor: 'var(--bg-surface)',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              {submittedData ? (
                <div style={{ textAlign: 'center', padding: '44px 12px' }}>
                  <CheckCircle2 size={52} color="var(--color-success)" style={{ margin: '0 auto 16px' }} />
                  <h3 className="h3" style={{ marginBottom: 8 }}>{t('contact.successTitle')}</h3>
                  <p className="body-sm text-muted" style={{ maxWidth: 380, margin: '0 auto 16px' }}>
                    {t('contact.successDesc')}
                  </p>
                  <div style={{
                    display: 'inline-flex',
                    flexDirection: 'column',
                    gap: 6,
                    padding: '12px 18px',
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: 'var(--md-surface-container-low)',
                    border: '1px solid var(--border-default)',
                    fontSize: '0.8125rem',
                    color: 'var(--text-secondary)',
                    marginBottom: 22,
                  }}>
                    <strong>{submittedData.subject}</strong>
                    <span>{submittedData.name} · {submittedData.email}</span>
                    <div>
                      <Badge variant={submittedData.emailNotified ? 'emerald' : 'sky'}>
                        {submittedData.emailNotified ? t('contact.emailSentBadge') : t('contact.savedQueueBadge')}
                      </Badge>
                    </div>
                    {submittedData.emailError && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ({submittedData.emailError})
                      </div>
                    )}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-md"
                      onClick={() => {
                        setSubmittedData(null);
                        setForm((prev) => ({ ...prev, subject: '', message: '' }));
                      }}
                    >
                      {t('contact.sendAnother')}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {/* Quick Inquiry Topic Pills */}
                  <div>
                    <div className="field-label" style={{ marginBottom: 8 }}>
                      {t('contact.quickTopicsLabel')}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {quickTopics.map((topic) => {
                        const active = form.subject === topic;
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, subject: topic }))}
                            className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ fontSize: '0.75rem' }}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="field">
                      <label htmlFor="contact-name" className="field-label">{t('contact.nameLabel')}</label>
                      <input
                        id="contact-name"
                        className="input"
                        type="text"
                        placeholder={t('contact.namePlaceholder')}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="contact-email" className="field-label">{t('contact.emailLabel')}</label>
                      <input
                        id="contact-email"
                        className="input"
                        type="email"
                        placeholder={t('contact.emailPlaceholder')}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="contact-subject" className="field-label">{t('contact.subjectLabel')}</label>
                    <input
                      id="contact-subject"
                      className="input"
                      type="text"
                      placeholder={t('contact.subjectPlaceholder')}
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="contact-message" className="field-label">{t('contact.messageLabel')}</label>
                    <textarea
                      id="contact-message"
                      className="textarea"
                      placeholder={t('contact.messagePlaceholder')}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      style={{ minHeight: 132 }}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={loading}
                    loadingLabel={t('contact.submitting')}
                    style={{ marginTop: 4, alignSelf: 'flex-start' }}
                  >
                    <Send size={16} /> {t('contact.submitBtn')}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
