import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, perPage, total, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil((total || 0) / perPage));
  if (total <= perPage) return null;

  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);

  return (
    <nav
      aria-label="Pagination"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        paddingTop: 16,
        marginTop: 16,
        borderTop: '1px solid var(--border-default)',
      }}
    >
      <span className="caption" style={{ color: 'var(--text-muted)' }}>
        Showing {start}–{end} of {total}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft size={14} /> Previous
        </button>
        <span className="caption" style={{ fontWeight: 600, padding: '0 6px', color: 'var(--text-secondary)' }}>
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </nav>
  );
}
