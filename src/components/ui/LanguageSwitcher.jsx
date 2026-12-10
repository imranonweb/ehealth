import { useLanguage } from '../../contexts/LanguageContext';

export function LanguageSwitcher({ size = 'sm' }) {
  const { language, setLanguage } = useLanguage();
  const isSmall = size === 'sm';

  return (
    <div
      role="group"
      aria-label="Switch language"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-surface-muted)',
        padding: 2,
        gap: 2,
        flexShrink: 0,
      }}
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        style={{
          border: 'none',
          borderRadius: 'var(--radius-sm)',
          padding: isSmall ? '4px 8px' : '5px 10px',
          fontSize: isSmall ? '0.6875rem' : '0.75rem',
          fontWeight: 700,
          cursor: 'pointer',
          backgroundColor: language === 'en' ? 'var(--bg-surface)' : 'transparent',
          color: language === 'en' ? 'var(--accent-text)' : 'var(--text-muted)',
          boxShadow: language === 'en' ? 'var(--shadow-xs)' : 'none',
          transition: 'all var(--transition-fast)',
        }}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('bn')}
        aria-pressed={language === 'bn'}
        style={{
          border: 'none',
          borderRadius: 'var(--radius-sm)',
          padding: isSmall ? '4px 8px' : '5px 10px',
          fontSize: isSmall ? '0.6875rem' : '0.75rem',
          fontWeight: 700,
          cursor: 'pointer',
          backgroundColor: language === 'bn' ? 'var(--bg-surface)' : 'transparent',
          color: language === 'bn' ? 'var(--accent-text)' : 'var(--text-muted)',
          boxShadow: language === 'bn' ? 'var(--shadow-xs)' : 'none',
          transition: 'all var(--transition-fast)',
        }}
      >
        বাং
      </button>
    </div>
  );
}
