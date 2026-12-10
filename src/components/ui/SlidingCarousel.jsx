import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function SlidingCarousel({
  eyebrow,
  title,
  subtitle,
  action = null,
  ariaLabel = 'Sliding card carousel',
  children,
}) {
  const trackRef = useRef(null);

  const slideBy = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <div>
      <div className="bento-section-header split">
        <div>
          {eyebrow && <span className="section-eyebrow">{eyebrow}</span>}
          {title && <h2 className="section-display-title">{title}</h2>}
          {subtitle && <p className="section-lead" style={{ marginTop: 6 }}>{subtitle}</p>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {action}
          <div style={{ display: 'inline-flex', gap: 8 }} role="group" aria-label={`${title || ariaLabel} slide controls`}>
            <button
              type="button"
              className="slide-nav-btn"
              onClick={() => slideBy(-1)}
              aria-label={`Scroll ${title || ariaLabel} left`}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="slide-nav-btn"
              onClick={() => slideBy(1)}
              aria-label={`Scroll ${title || ariaLabel} right`}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        className="sliding-track"
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
      >
        {children}
      </div>
    </div>
  );
}
