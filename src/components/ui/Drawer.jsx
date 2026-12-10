import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

/**
 * Drawer — renders via a portal into document.body so it always
 * escapes any overflow:hidden / stacking-context ancestor.
 */
export function Drawer({ isOpen, onClose, title, children, width = 520, className = '' }) {
  const overlayRef = useRef(null);
  const panelRef = useRef(null);

  useFocusTrap(panelRef, isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
    document.body.style.overflow = '';
  }, [isOpen]);

  if (!isOpen) return null;

  const resolvedWidth = typeof width === 'number' ? `${width}px` : (width || '560px');

  return createPortal(
    <>
      {/* Backdrop overlay */}
      <div
        className="drawer-overlay open"
        ref={overlayRef}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <aside
        ref={panelRef}
        className={`drawer open ${className}`}
        style={{
          '--drawer-target-width': resolvedWidth,
          maxWidth: '100vw',
          width: `min(100vw, ${resolvedWidth})`,
        }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <div className="drawer-header">
          <h2 className="drawer-title">{title}</h2>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </>,
    document.body
  );
}
