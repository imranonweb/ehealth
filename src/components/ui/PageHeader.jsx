export function PageHeader({ title, subtitle, badge, actions, className = '' }) {
  return (
    <div className={`page-header ${className}`}>
      <div className="page-header-text">
        {badge && <div style={{ marginBottom: 8 }}>{badge}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}
