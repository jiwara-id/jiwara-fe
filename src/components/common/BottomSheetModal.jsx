import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Modal adaptif Jiwara:
 * - Mobile (< 1024px): Bottom sheet (radius atas 28px, handle 44x5px, max-height 92dvh, safe area).
 * - Desktop (>= 1024px): Dialog terpusat (max-width 720px, radius 28px).
 */
export default function BottomSheetModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 720,
  hideHeader = false,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="jw-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
      onClick={onClose}
    >
      <div
        className="jw-sheet-panel"
        style={{ '--sheet-max-width': `${maxWidth}px` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="jw-sheet-handle-row" aria-hidden="true">
          <span className="jw-sheet-handle" />
        </div>

        {!hideHeader && (
          <div className="jw-sheet-header">
            <div className="jw-sheet-title-wrap">
              {title && <h2 className="jw-sheet-title">{title}</h2>}
              {subtitle && <p className="jw-sheet-subtitle">{subtitle}</p>}
            </div>
            <button
              type="button"
              className="jw-sheet-close"
              onClick={onClose}
              aria-label="Tutup"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="jw-sheet-body">{children}</div>
      </div>
    </div>
  );
}
