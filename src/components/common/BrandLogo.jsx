export function BrandLogo({ showLockup = false, compact = false, size = 34 }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        minWidth: 0,
        textDecoration: 'none',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect width="40" height="40" rx="10" fill="var(--accent)" />
        <path
          d="M17 10.5C17 9.67157 17.6716 9 18.5 9H21.5C22.3284 9 23 9.67157 23 10.5V17H29.5C30.3284 17 31 17.6716 31 18.5V21.5C31 22.3284 30.3284 23 29.5 23H23V29.5C23 30.3284 22.3284 31 21.5 31H18.5C17.6716 31 17 30.3284 17 29.5V23H10.5C9.67157 23 9 22.3284 9 21.5V18.5C9 17.6716 9.67157 17 10.5 17H17V10.5Z"
          fill="#FFFFFF"
        />
      </svg>

      {!compact && (
        <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1, minWidth: 0 }}>
          <span
            style={{
              fontSize: size >= 38 ? '1.125rem' : '1rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
            }}
          >
            E-Health
          </span>
          {showLockup && (
            <span
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                letterSpacing: '0.01em',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
              }}
            >
              Connecting Nation&apos;s Health
            </span>
          )}
        </span>
      )}
    </span>
  );
}
