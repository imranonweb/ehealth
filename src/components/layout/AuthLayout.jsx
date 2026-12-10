import { Outlet, Link } from 'react-router-dom';
import { ShieldCheck, HeartPulse, Lock } from 'lucide-react';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { BrandLogo } from '../common/BrandLogo';
import { useLanguage } from '../../contexts/LanguageContext';
import './AuthLayout.css';

export function AuthLayout() {
  const { t } = useLanguage();

  return (
    <div className="auth-layout">
      {/* Left Botanical Emerald Brand Panel */}
      <div className="auth-panel">
        <div className="auth-panel-inner">
          <div className="auth-panel-brand">
            <Link to="/" aria-label="E-Health Home" style={{ display: 'inline-flex', textDecoration: 'none' }}>
              <BrandLogo showLockup size={42} />
            </Link>
          </div>

          <div className="auth-panel-headline">
            <h2>
              {t('about.titleTop')}<br />
              {t('about.titleHighlight')}
            </h2>
            <p>{t('about.lead')}</p>
          </div>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <ShieldCheck size={18} />
              </div>
              <div>
                <div className="auth-highlight-title">{t('auth.panelS1Title')}</div>
                <div className="auth-highlight-sub">{t('auth.panelS1Sub')}</div>
              </div>
            </div>

            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <HeartPulse size={18} />
              </div>
              <div>
                <div className="auth-highlight-title">{t('auth.panelS2Title')}</div>
                <div className="auth-highlight-sub">{t('auth.panelS2Sub')}</div>
              </div>
            </div>

            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <Lock size={18} />
              </div>
              <div>
                <div className="auth-highlight-title">{t('auth.panelS3Title')}</div>
                <div className="auth-highlight-sub">{t('auth.panelS3Sub')}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Centered Auth Card Area */}
      <div className="auth-right">
        <div className="auth-right-topbar">
          <Link to="/" className="auth-mobile-brand" aria-label="E-Health Home">
            <BrandLogo showLockup size={32} />
          </Link>

          <div className="auth-top-actions">
            <LanguageSwitcher size="sm" />
            <ThemeSwitcher size="sm" />
          </div>
        </div>

        <div className="auth-form-center">
          <div className="auth-form-card">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
