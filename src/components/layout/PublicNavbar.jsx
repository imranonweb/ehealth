import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getDefaultRoute } from '../../lib/permissions';
import './PublicLayout.css';

export function PublicNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { user, role } = useAuth();
  const { t } = useLanguage();

  const workspacePath = user && role ? getDefaultRoute(role) : null;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    if (mobileMenuOpen) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  return (
    <>
      <header className={`public-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="container public-nav">
          <Link to="/" className="public-logo" aria-label="E-Health Home">
            <BrandLogo showLockup size={36} />
          </Link>

          <nav className="public-nav-links" aria-label="Primary navigation">
            <Link to="/" className={location.pathname === '/' ? 'active' : ''}>{t('nav.home')}</Link>
            <Link to="/doctors" className={location.pathname === '/doctors' ? 'active' : ''}>{t('nav.doctors', 'Find Doctors')}</Link>
            <Link to="/about" className={location.pathname === '/about' ? 'active' : ''}>{t('nav.about')}</Link>
            <Link to="/contact" className={location.pathname === '/contact' ? 'active' : ''}>{t('nav.contact')}</Link>
          </nav>

          <div className="public-nav-actions">
            <LanguageSwitcher size="sm" />
            <ThemeSwitcher size="sm" />
            {workspacePath ? (
              <Link to={workspacePath} className="btn btn-primary btn-md hide-mobile">
                <LayoutDashboard size={15} /> {t('nav.goToWorkspace')}
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-md hide-mobile">{t('nav.signIn')}</Link>
                <Link to="/register" className="btn btn-primary btn-md hide-mobile">
                  {t('nav.getStarted')}
                </Link>
              </>
            )}
            <button
              type="button"
              className="mobile-nav-toggle"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <>
          <div className="mobile-nav-scrim" onClick={() => setMobileMenuOpen(false)} />
          <div className="mobile-nav-dropdown" role="dialog" aria-label="Mobile Navigation">
            <Link to="/" onClick={() => setMobileMenuOpen(false)}>{t('nav.home')}</Link>
            <Link to="/doctors" onClick={() => setMobileMenuOpen(false)}>{t('nav.doctors', 'Find Doctors')}</Link>
            <Link to="/about" onClick={() => setMobileMenuOpen(false)}>{t('nav.about')}</Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)}>{t('nav.contact')}</Link>
            <div className="mobile-nav-buttons">
              {workspacePath ? (
                <Link to={workspacePath} className="btn btn-primary btn-md w-full" onClick={() => setMobileMenuOpen(false)}>
                  <LayoutDashboard size={15} /> {t('nav.goToWorkspace')}
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-secondary btn-md w-full" onClick={() => setMobileMenuOpen(false)}>{t('nav.signIn')}</Link>
                  <Link to="/register" className="btn btn-primary btn-md w-full" onClick={() => setMobileMenuOpen(false)}>
                    {t('nav.getStarted')} <ArrowRight size={16} />
                  </Link>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
