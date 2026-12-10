import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';

/**
 * Compact Material You patient lookup strip for provider dashboards.
 * Navigates to the role's patient directory pre-filtered by Health ID or name.
 */
export function QuickPatientLookup({ targetPath, placeholder, buttonLabel }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate(targetPath);
      return;
    }
    navigate(`${targetPath}?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="card"
      style={{
        padding: '12px 16px',
        marginBottom: 'var(--sp-5)',
        borderRadius: 'var(--radius-xl)',
        backgroundColor: 'var(--md-surface-container-low)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flexWrap: 'wrap',
      }}
    >
      <div className="input-icon-wrap" style={{ flex: '1 1 240px', minWidth: 0 }}>
        <Search size={16} className="input-icon" aria-hidden="true" />
        <input
          type="search"
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          style={{ borderRadius: 'var(--radius-full)' }}
        />
      </div>
      <button type="submit" className="btn btn-primary btn-md" style={{ flexShrink: 0 }}>
        {buttonLabel} <ArrowRight size={15} />
      </button>
    </form>
  );
}
