export function BrandLogo({ compact = false, size = 34 }) {
  const height = compact ? Math.min(size, 30) : size;

  return (
    <span className="brand-logo-badge">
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
