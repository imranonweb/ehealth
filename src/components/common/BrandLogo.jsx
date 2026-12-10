import { useId } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

export function BrandLogo({ showLockup = false, compact = false, size = 36 }) {
  const gradId = useId();
  const { t } = useLanguage();
  const iconSize = compact ? Math.min(size, 40) : size;

  return (
    <span className="brand-logo-root">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="brand-logo-mark"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="52%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#0891B2" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="14" fill={`url(#${gradId})`} />
        <rect x="1.5" y="1.5" width="45" height="45" rx="12.5" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="1.2" />
        <rect x="19" y="10" width="10" height="28" rx="3.5" fill="#FFFFFF" fillOpacity="0.24" />
        <rect x="10" y="19" width="28" height="10" rx="3.5" fill="#FFFFFF" fillOpacity="0.24" />
        <path
          d="M8.5 24.5H16.2L19.8 15.2L24.5 32.8L29.1 20.4L32.2 24.5H39.5"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {!compact && (
        <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.08, minWidth: 0 }}>
          <span
            style={{
              fontFamily: "'Plus Jakarta Sans', 'DM Sans', sans-serif",
              fontSize: iconSize >= 38 ? '1.25rem' : '1.0625rem',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: 'var(--accent-text)' }}>E-</span>
            <span style={{ color: 'var(--text-primary)' }}>Health</span>
          </span>
          {showLockup && (
            <span
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                letterSpacing: '0.01em',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                marginTop: 2,
              }}
            >
              {t('brand.lockup')}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
