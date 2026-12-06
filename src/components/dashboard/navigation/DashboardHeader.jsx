import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import NotificationBell from './NotificationBell';

/**
 * Header adaptif Jiwara:
 * - Mobile: sticky dengan backdrop blur saat scroll. Sub-halaman menampilkan tombol back bulat 40px.
 * - Desktop: judul Playfair/Fraunces 26px + subjudul + aksi kanan opsional.
 */
export default function DashboardHeader({
  title,
  subtitle,
  backTo,
  onBack,
  rightAction,
  showNotificationBtn = false,
}) {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleBack = () => {
    if (onBack) return onBack();
    if (backTo) return navigate(backTo);
    navigate(-1);
  };

  const isSubpage = Boolean(backTo || onBack);
  const defaultAction = showNotificationBtn ? <NotificationBell /> : null;

  const actionNode = rightAction ?? defaultAction;

  return (
    <>
      <header className={`jw-mobile-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="jw-mobile-header-left">
          {isSubpage && (
            <button
              type="button"
              className="jw-back-btn"
              onClick={handleBack}
              aria-label="Kembali"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div style={{ minWidth: 0 }}>
            {title && (
              <h1
                className="jw-display"
                style={{
                  fontSize: isSubpage ? 20 : 22,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {title}
              </h1>
            )}
            {subtitle && (
              <p
                style={{
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actionNode && <div style={{ flexShrink: 0 }}>{actionNode}</div>}
      </header>

      {title && (
        <header className="jw-desktop-header">
          <div style={{ minWidth: 0 }}>
            {isSubpage && (
              <button
                type="button"
                onClick={handleBack}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: 6,
                }}
              >
                <ArrowLeft size={15} />
                <span>Kembali</span>
              </button>
            )}
            <h1 className="jw-page-title">{title}</h1>
            {subtitle && <p className="jw-page-sub">{subtitle}</p>}
          </div>
          {actionNode && <div style={{ flexShrink: 0 }}>{actionNode}</div>}
        </header>
      )}
    </>
  );
}
