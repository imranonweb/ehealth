import { Link } from 'react-router-dom';
import {
  ShieldCheck, Database, Lock, HeartPulse,
  Stethoscope, FlaskConical, Building2, ArrowRight, CheckCircle2,
} from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { Badge } from '../../components/ui/shadcn/Badge';
import { useLanguage } from '../../contexts/LanguageContext';

export function AboutUs() {
  const { t } = useLanguage();

  const pillars = [
    {
      icon: Lock,
      title: t('about.pillar1Title'),
      desc: t('about.pillar1Desc'),
      bg: 'var(--accent-subtle)',
      color: 'var(--accent)',
    },
    {
      icon: Database,
      title: t('about.pillar2Title'),
      desc: t('about.pillar2Desc'),
      bg: 'var(--color-blue-bg)',
      color: 'var(--color-blue)',
    },
    {
      icon: ShieldCheck,
      title: t('about.pillar3Title'),
      desc: t('about.pillar3Desc'),
      bg: 'var(--color-purple-bg)',
      color: 'var(--color-purple)',
    },
  ];

  const portals = [
    {
      icon: HeartPulse,
      title: t('about.portalPatientTitle'),
      desc: t('about.portalPatientDesc'),
      badge: 'emerald',
      roleTag: t('role.patient'),
    },
    {
      icon: Stethoscope,
      title: t('about.portalDoctorTitle'),
      desc: t('about.portalDoctorDesc'),
      badge: 'sky',
      roleTag: t('role.doctor'),
    },
    {
      icon: FlaskConical,
      title: t('about.portalDiagTitle'),
      desc: t('about.portalDiagDesc'),
      badge: 'amber',
      roleTag: t('role.diagnostics'),
    },
    {
      icon: Building2,
      title: t('about.portalHospTitle'),
      desc: t('about.portalHospDesc'),
      badge: 'coral',
      roleTag: t('role.hospital'),
    },
  ];

  return (
    <div style={{
      minHeight: '100dvh',
      backgroundColor: 'var(--bg-app)',
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      overflowX: 'hidden',
    }}>
      <PublicNavbar />

      <main style={{ flex: 1 }}>
        {/* ── Mission Hero ─────────────────────────────────────────────── */}
        <section style={{
          padding: 'clamp(52px, 8vw, 96px) 0 clamp(40px, 6vw, 72px)',
          borderBottom: '1px solid var(--border-default)',
          background: 'radial-gradient(circle at 20% 15%, rgba(5, 150, 105, 0.11), transparent 45%), radial-gradient(circle at 82% 20%, rgba(2, 132, 199, 0.08), transparent 42%), var(--bg-surface)',
        }}>
          <div className="container" style={{ textAlign: 'center', maxWidth: 860 }}>
            <Badge variant="emerald" style={{ marginBottom: 16 }}>
              <ShieldCheck size={13} style={{ marginRight: 6 }} />
              {t('about.eyebrow')}
            </Badge>

            <h1 className="h1" style={{
              margin: '0 0 20px',
              fontSize: 'clamp(1.9rem, 4.2vw, 3rem)',
              letterSpacing: '-0.035em',
              lineHeight: 1.15,
            }}>
              {t('about.titleTop')}<br />
              <span style={{
                background: 'linear-gradient(125deg, var(--accent), #0284C7)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
                {t('about.titleHighlight')}
              </span>
            </h1>

            <p className="body-lg" style={{
              color: 'var(--text-secondary)',
              margin: '0 auto 28px',
              maxWidth: 680,
              lineHeight: 1.7,
            }}>
              {t('about.lead')}
            </p>

            <div style={{
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}>
              <Badge variant="outline">
                <CheckCircle2 size={13} color="var(--accent)" style={{ marginRight: 5 }} />
                {t('about.chipRls')}
              </Badge>
              <Badge variant="outline">
                <CheckCircle2 size={13} color="var(--accent)" style={{ marginRight: 5 }} />
                {t('about.chipConsent')}
              </Badge>
              <Badge variant="outline">
                <CheckCircle2 size={13} color="var(--accent)" style={{ marginRight: 5 }} />
                {t('about.chipBilingual')}
              </Badge>
            </div>
          </div>
        </section>

        {/* ── Core Architecture Pillars ────────────────────────────────── */}
        <section style={{
          padding: 'clamp(48px, 6vw, 84px) 0',
          borderBottom: '1px solid var(--border-default)',
        }}>
          <div className="container">
            <div style={{ textAlign: 'center', marginBottom: 'clamp(28px, 4vw, 44px)' }}>
              <span className="label" style={{ color: 'var(--accent)' }}>{t('about.pillarsEyebrow')}</span>
              <h2 className="h2" style={{ fontSize: 'clamp(1.5rem, 3.4vw, 2.05rem)', marginTop: 8 }}>
                {t('about.pillarsTitle')}
              </h2>
            </div>

            <div className="grid-3" style={{ gap: 'clamp(16px, 2.5vw, 24px)' }}>
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="card"
                    style={{
                      padding: 'clamp(22px, 3.5vw, 30px)',
                      borderRadius: 'var(--radius-xl)',
                      backgroundColor: 'var(--md-surface-container-low)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    <div style={{
                      width: 48,
                      height: 48,
                      borderRadius: 'var(--radius-lg)',
                      background: pillar.bg,
                      color: pillar.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <Icon size={23} />
                    </div>
                    <h3 className="h3" style={{ margin: 0 }}>{pillar.title}</h3>
                    <p className="body-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Connected 4-Portal Ecosystem ─────────────────────────────── */}
        <section style={{
          padding: 'clamp(48px, 7vw, 88px) 0',
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-default)',
        }}>
          <div className="container">
            <div style={{ textAlign: 'center', marginBottom: 'clamp(28px, 5vw, 48px)' }}>
              <span className="label" style={{ color: 'var(--accent)' }}>{t('about.ecosystemEyebrow')}</span>
              <h2 className="h2" style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)', margin: '10px 0 12px' }}>
                {t('about.ecosystemTitle')}
              </h2>
              <p className="body" style={{ color: 'var(--text-secondary)', maxWidth: 620, margin: '0 auto' }}>
                {t('about.ecosystemSub')}
              </p>
            </div>

            <div className="grid-2" style={{ gap: 'clamp(16px, 2.5vw, 24px)' }}>
              {portals.map((portal) => {
                const Icon = portal.icon;
                return (
                  <div
                    key={portal.title}
                    className="card card-hover"
                    style={{
                      padding: 'clamp(22px, 3.5vw, 28px)',
                      borderRadius: 'var(--radius-xl)',
                      backgroundColor: 'var(--md-surface-container-low)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 16,
                    }}
                  >
                    <div style={{
                      width: 46,
                      height: 46,
                      borderRadius: 'var(--radius-lg)',
                      backgroundColor: 'var(--accent-subtle)',
                      color: 'var(--accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Icon size={22} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Badge variant={portal.badge} style={{ marginBottom: 8 }}>
                        {portal.roleTag}
                      </Badge>
                      <h3 className="h3" style={{ fontSize: '1.0625rem', marginBottom: 6 }}>
                        {portal.title}
                      </h3>
                      <p className="body-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                        {portal.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Institutional CTA ────────────────────────────────────────── */}
        <section style={{ padding: 'clamp(44px, 6vw, 76px) 0' }}>
          <div className="container">
            <div style={{
              background: 'linear-gradient(135deg, rgba(5,150,105,0.12), rgba(2,132,199,0.08))',
              border: '1.5px solid rgba(5,150,105,0.35)',
              borderRadius: 'var(--radius-xl)',
              padding: 'clamp(30px, 5vw, 56px) clamp(20px, 4vw, 48px)',
              textAlign: 'center',
            }}>
              <h2 className="h2" style={{
                fontSize: 'clamp(1.375rem, 3vw, 2rem)',
                marginBottom: 12,
              }}>
                {t('about.ctaTitle')}
              </h2>
              <p className="body" style={{
                color: 'var(--text-secondary)',
                maxWidth: 560,
                margin: '0 auto 28px',
                lineHeight: 1.65,
              }}>
                {t('about.ctaDesc')}
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/contact" className="btn btn-primary btn-lg">
                  {t('about.ctaContact')} <ArrowRight size={16} />
                </Link>
                <Link to="/register" className="btn btn-secondary btn-lg">
                  {t('about.ctaStart')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
