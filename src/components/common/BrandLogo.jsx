export function BrandLogo({ compact = false, size = 38 }) {
  const height = compact ? Math.min(size, 36) : size;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        minWidth: 0,
        textDecoration: 'none',
      }}
    >
      <img
        src="/Ehealthlogo.png"
        alt="E-Health"
        style={{
          height,
          width: 'auto',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </span>
  );
}
