import { useState } from 'react';
import { Mail, MapPin, Send, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { validateRequired, validateEmail } from '../../lib/validators';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../contexts/LanguageContext';

export function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const valErr =
      validateRequired(form.name, 'Your name') ||
      validateEmail(form.email) ||
      validateRequired(form.subject, 'Subject') ||
      validateRequired(form.message, 'Message');

    if (valErr) {
      toastError(valErr);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('contact_inquiries').insert([{
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      }]);

      if (error) throw error;

      setSubmitted(true);
      success('Inquiry saved! The engineering team will review your message.');
    } catch (err) {
      console.error('Contact inquiry failed:', err);
      toastError(err?.message || 'Unable to submit inquiry right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: 'var(--bg-app)', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />

      <main className="container" style={{ padding: 'clamp(40px, 6vw, 80px) var(--sp-6)', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 48px' }}>
          <span className="label">{t('contact.eyebrow')}</span>
          <h1 className="h1" style={{ margin: '8px 0 12px' }}>{t('contact.title')}</h1>
          <p className="page-sub">{t('contact.lead')}</p>
        </div>

        <div className="grid-2" style={{ gap: 'var(--sp-8)', width: '100%', maxWidth: 960, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <MapPin size={20} color="var(--accent)" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Project Location</h3>
              </div>
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', paddingLeft: 32 }}>
                E-Health Capstone Team<br />
                Dhaka, Bangladesh
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <Mail size={20} color="var(--accent)" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Project Repository &amp; Support</h3>
              </div>
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', paddingLeft: 32 }}>
                <a
                  href="https://github.com/imranonweb/ehealth"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--accent-text)', fontWeight: 600, textDecoration: 'none' }}
                >
                  github.com/imranonweb/ehealth
                </a>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Open-Source Engineering &amp; Provider Onboarding Desk
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 24, marginTop: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <ShieldCheck size={18} color="var(--accent)" />
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Security Standard</h3>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                E-Health enforces database-level Row-Level Security (RLS), patient-only public signup, explicit consent governance, and short-lived signed document URLs.
              </p>
            </div>
          </div>

          <div className="card" style={{ padding: 'var(--sp-8)', backgroundColor: 'var(--bg-surface)' }}>
            {submitted ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <CheckCircle2 size={48} color="var(--color-success)" style={{ margin: '0 auto 16px' }} />
                <h3 className="h3" style={{ marginBottom: 8 }}>Inquiry Recorded</h3>
                <p className="body-sm text-muted" style={{ marginBottom: 24 }}>
                  Thank you for reaching out. Your inquiry has been persisted for review.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-md"
                  onClick={() => { setSubmitted(false); setForm({ name: '', email: '', subject: '', message: '' }); }}
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div className="form-row">
                  <div className="field">
                    <label htmlFor="contact-name" className="field-label">{t('contact.nameLabel')}</label>
                    <input
                      id="contact-name"
                      className="input"
                      type="text"
                      placeholder="Dr. / Mr. / Ms."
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
                      placeholder="name@domain.com"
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
                    placeholder="Institutional Onboarding / Technical Question"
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
                    placeholder="Describe your query or institutional onboarding details..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    style={{ minHeight: 120 }}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={loading}
                  loadingLabel="Submitting Inquiry…"
                  style={{ marginTop: 8, alignSelf: 'flex-start' }}
                >
                  <Send size={16} /> {t('contact.submitBtn')}
                </Button>
              </form>
            )}
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
