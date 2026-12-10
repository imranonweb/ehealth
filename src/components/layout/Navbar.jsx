import { Search, Menu, LogOut, User } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getInitials } from '../../lib/utils';
import { ROLES, getDefaultRoute } from '../../lib/permissions';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { BrandLogo } from '../common/BrandLogo';
import './Navbar.css';

export function Navbar({ role, profile, onMenuClick }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const profileRef = useRef(null);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { t } = useLanguage();

  const userName = profile?.full_name || 'User';
  const roleName = role ? role.charAt(0).toUpperCase() + role.slice(1) : '';

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const keyHandler = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, []);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    const encoded = encodeURIComponent(q);
    if (role === ROLES.PATIENT) {
      navigate(`/patient/history?search=${encoded}`);
    } else if (role === ROLES.DOCTOR) {
      navigate(`/doctor/patients?q=${encoded}`);
    } else if (role === ROLES.DIAGNOSTICS) {
      navigate(`/diagnostics/patients?q=${encoded}`);
    } else if (role === ROLES.HOSPITAL) {
      navigate(`/hospital/patients?q=${encoded}`);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (e) {
      console.error('Sign out error:', e);
    }
  };

  const searchPlaceholder =
    role === ROLES.PATIENT
      ? t('common.searchPatientSelfPlaceholder')
      : t('common.searchPatientPlaceholder');

  return (
    <header className="navbar">
      <button type="button" className="navbar-menu-btn" onClick={onMenuClick} aria-label="Open navigation menu">
        <Menu size={20} />
      </button>

      <Link to={getDefaultRoute(role)} className="navbar-mobile-brand" aria-label="E-Health Home">
        <BrandLogo compact size={30} />
      </Link>

      <form className="navbar-search" onSubmit={handleGlobalSearch} role="search">
        <Search size={15} className="navbar-search-icon" />
        <input
          ref={searchInputRef}
          type="search"
          value={globalQuery}
          onChange={(e) => setGlobalQuery(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label="Global workspace search"
        />
      </form>

      <div className="navbar-actions">
        <div className="hide-mobile">
          <LanguageSwitcher size="sm" />
        </div>

        <div className="hide-mobile">
          <ThemeSwitcher size="sm" />
        </div>

        <div className="navbar-profile-wrap" ref={profileRef}>
          <button
            type="button"
            className="navbar-profile"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
          >
            <div className="avatar avatar-sm avatar-teal">
              {getInitials(userName)}
            </div>
            <div className="navbar-profile-info hide-mobile">
              <div className="navbar-profile-name">{userName}</div>
              <div className="navbar-profile-role">{roleName}</div>
            </div>
          </button>

          {profileOpen && (
            <div className="navbar-profile-dropdown" role="menu">
              <div className="navbar-dropdown-header">
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>{userName}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{profile?.email || 'Authenticated User'}</div>
              </div>
              <div className="navbar-dropdown-divider" />
              <button
                type="button"
                role="menuitem"
                className="navbar-dropdown-item"
                onClick={() => { navigate(`/${role}/profile`); setProfileOpen(false); }}
              >
                <User size={15} /> {t('nav.personalProfile')}
              </button>
              <div className="navbar-dropdown-divider" />
              <button
                type="button"
                role="menuitem"
                className="navbar-dropdown-item danger"
                onClick={handleSignOut}
              >
                <LogOut size={15} /> {t('nav.signOut')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
