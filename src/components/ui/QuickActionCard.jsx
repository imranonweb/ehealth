import { Link } from 'react-router-dom';
import './QuickActionCard.css';

const washBackgroundMap = {
  'var(--color-blue)': 'var(--color-blue-bg)',
  'var(--color-purple)': 'var(--color-purple-bg)',
  'var(--color-teal)': 'var(--color-teal-bg)',
  'var(--color-success)': 'var(--color-success-bg)',
  'var(--color-warning)': 'var(--color-warning-bg)',
  'var(--color-danger)': 'var(--color-danger-bg)',
  'var(--accent)': 'var(--accent-subtle)',
};

export function QuickActionCard({ to, icon: Icon, label, description, color = 'var(--accent)' }) {
  const backgroundWash = washBackgroundMap[color] || 'var(--accent-subtle)';

  return (
    <Link to={to} className="quick-action-card">
      <div className="quick-action-icon-wrap" style={{ color, backgroundColor: backgroundWash }}>
        <Icon size={20} strokeWidth={2.5} aria-hidden="true" />
      </div>
      <div className="quick-action-content">
        <h3 className="quick-action-label">{label}</h3>
        {description && <p className="quick-action-desc">{description}</p>}
      </div>
    </Link>
  );
}
