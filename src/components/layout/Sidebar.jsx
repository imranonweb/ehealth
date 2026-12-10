import { NavLink, Link, useNavigate } from 'react-router-dom';
import { LogOut, ChevronRight, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { roleConfig } from '../../lib/permissions';
import { getInitials } from '../../lib/utils';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { BrandLogo } from '../common/BrandLogo';
import './Sidebar.css';

export function Sidebar({ role, profile, isOpen, onClose, pendingConsentCount = 0 }) {
  const config = roleConfig[role];
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { t } = useLanguage();

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  if (!config) return null;

  const userName = profile?.full_name || 'User';

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/" aria-label="E-Health Home" style={{ display: 'flex', flexDirection: 'column', gap: 5, textDecoration: 'none', minWidth: 0 }}>
            <BrandLogo size={32} />
            <div className="sidebar-brand-role">{t(`role.${role}`, config.label)}</div>
          </Link>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-scroll">
          <div className="sidebar-group">
            <div className="sidebar-group-label">{t('nav.navigation')}</div>
            <nav className="sidebar-nav" role="navigation" aria-label="Main navigation">
              {config.sidebar.map((item) => {
                const Icon = item.icon;
                const dynamicBadge =
                  item.path === '/patient/providers' && pendingConsentCount > 0
                    ? pendingConsentCount
                    : item.badge;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === `/${role}`}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    onClick={onClose}
                  >
                    <span className="sidebar-link-icon"><Icon size={18} /></span>
                    <span className="sidebar-link-text">{t(`sidebar.${item.label}`, item.label)}</span>
                    {dynamicBadge && <span className="sidebar-link-badge">{dynamicBadge}</span>}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-theme-bar">
            <span className="sidebar-theme-label">{t('nav.language')}</span>
            <LanguageSwitcher size="sm" />
          </div>

          <div className="sidebar-theme-bar">
            <span className="sidebar-theme-label">{t('nav.theme')}</span>
            <ThemeSwitcher size="sm" />
          </div>

          <button
            type="button"
            className="sidebar-user"
            style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none' }}
            onClick={() => { navigate(`/${role}/profile`); onClose?.(); }}
          >
            <div className="avatar avatar-sm avatar-teal" style={{ flexShrink: 0 }}>
              {getInitials(userName)}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name truncate">{userName}</div>
              <div className="sidebar-user-role">{role?.charAt(0).toUpperCase() + role?.slice(1)} Account</div>
            </div>
            <ChevronRight size={14} className="sidebar-user-arrow" />
          </button>

          <button type="button" className="sidebar-signout-btn" onClick={handleSignOut}>
            <LogOut size={15} />
            <span>{t('nav.signOut')}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
