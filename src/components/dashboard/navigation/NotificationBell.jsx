import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Stethoscope, CalendarPlus, Inbox, AlertCircle, MessageCircle, CalendarCheck, CalendarX, Wallet, Ticket, ShieldCheck } from 'lucide-react';
import BottomSheetModal from '../../common/BottomSheetModal';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../../service/notificationService';
import { refreshCurrentUser } from '../../../service/authService';
import { useDashboardNav } from '../../../context/DashboardNavContext';
import { useToast } from '../../../context/ToastContext';

const formatTimeAgoWib = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function iconForType(type) {
  if (type === 'PSYCHOLOGIST_VERIFICATION') return Stethoscope;
  if (type === 'EVENT_PROPOSAL') return CalendarPlus;
  if (type === 'CHAT_MESSAGE') return MessageCircle;
  if (type === 'APPOINTMENT_CONFIRMED') return CalendarCheck;
  if (type === 'APPOINTMENT_CANCELLED') return CalendarX;
  if (type === 'PAYMENT_PAID' || type === 'PAYMENT_EXPIRED') return Wallet;
  if (type === 'EVENT_REGISTERED') return Ticket;
  if (type === 'REPORT_RESOLVED') return ShieldCheck;
  return Bell;
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const { onUpdateUser } = useDashboardNav();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchList = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const data = await listNotifications({ limit: 20 });
      const rows = Array.isArray(data) ? data : data?.items || [];
      setItems(rows);
    } catch (err) {
      if (showSpinner) setError(err.message || 'Gagal memuat notifikasi.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listNotifications({ limit: 20 })
      .then((data) => {
        if (cancelled) return;
        const rows = Array.isArray(data) ? data : data?.items || [];
        setItems(rows);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const handleOpen = () => {
    setOpen(true);
    fetchList(true);
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showToast('Semua notifikasi ditandai sudah dibaca.');
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui notifikasi.', 'error');
    }
  };

  const handleItemClick = async (n) => {
    if (!n.is_read) {
      markNotificationRead(n.id_notification).catch(() => {});
      setItems((prev) =>
        prev.map((item) => (item.id_notification === n.id_notification ? { ...item, is_read: true } : item))
      );
    }

    setOpen(false);

    if (n.type === 'PSYCHOLOGIST_VERIFICATION') {
      try {
        const fresh = await refreshCurrentUser();
        if (fresh) onUpdateUser?.(fresh);
      } catch {
        // ignore
      }
      navigate('/profil-praktik');
      return;
    }

    if (n.type === 'EVENT_PROPOSAL') {
      const qs = n.reference_id ? `?tab=proposals&proposal=${encodeURIComponent(n.reference_id)}` : '?tab=proposals';
      navigate(`/events${qs}`);
      return;
    }

    if (n.type === 'CHAT_MESSAGE') {
      const qs = n.reference_id ? `?c=${encodeURIComponent(n.reference_id)}` : '';
      navigate(`/pesan${qs}`);
      return;
    }

    if (n.type === 'APPOINTMENT_CONFIRMED' || n.type === 'APPOINTMENT_CANCELLED') {
      navigate('/janji-temu');
      return;
    }

    if (n.type === 'PAYMENT_PAID' || n.type === 'PAYMENT_EXPIRED') {
      navigate('/janji-temu');
      return;
    }

    if (n.type === 'EVENT_REGISTERED') {
      navigate('/events');
      return;
    }

    if (n.type === 'REPORT_RESOLVED') {
      navigate('/komunitas');
      return;
    }

    // Fallback aman untuk tipe notifikasi lain/belum dikenal
    if (String(n.type || '').includes('APPOINTMENT')) {
      navigate('/janji-temu');
    } else if (String(n.type || '').includes('CHAT') || String(n.type || '').includes('MESSAGE')) {
      navigate('/pesan');
    }
  };

  return (
    <>
      <button
        type="button"
        className="jw-icon-btn"
        style={{ position: 'relative' }}
        onClick={handleOpen}
        aria-label={unreadCount > 0 ? `Notifikasi (${unreadCount} belum dibaca)` : 'Notifikasi'}
        title="Notifikasi"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              minWidth: 16,
              height: 16,
              padding: '0 4px',
              borderRadius: 9999,
              background: 'var(--accent)',
              color: '#FFFFFF',
              fontSize: 10,
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1.5px solid #FFFFFF',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <BottomSheetModal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Notifikasi"
        subtitle={unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : 'Semua pemberitahuanmu'}
        maxWidth={500}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {unreadCount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="jw-btn-ghost jw-btn-sm" onClick={handleMarkAllRead}>
                <CheckCheck size={14} />
                <span>Tandai semua dibaca</span>
              </button>
            </div>
          )}

          {error && (
            <div className="jw-alert error">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} /> {error}
              </span>
            </div>
          )}

          {loading ? (
            <div className="jw-skeleton" style={{ height: 140 }} />
          ) : items.length === 0 ? (
            <div className="jw-empty-card" style={{ padding: '24px 16px' }}>
              <div className="jw-empty-illustration">
                <Inbox size={24} />
              </div>
              <p style={{ fontSize: 13.5, fontWeight: 700 }}>Belum ada notifikasi</p>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Pesan baru, jadwal sesi, pembayaran, tiket event, dan hasil laporan akan muncul di sini.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {items.map((n) => {
                const Icon = iconForType(n.type);
                return (
                  <button
                    key={n.id_notification}
                    type="button"
                    onClick={() => handleItemClick(n)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: 14,
                      border: `1px solid ${n.is_read ? 'var(--border-color)' : 'var(--primary-border)'}`,
                      background: n.is_read ? 'var(--bg-card)' : 'var(--primary-light)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 12,
                      width: '100%',
                    }}
                  >
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: n.is_read ? 'var(--bg-page)' : '#FFFFFF',
                        color: n.type === 'EVENT_PROPOSAL' ? 'var(--accent)' : 'var(--primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} />
                    </span>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                          {n.title || 'Pemberitahuan'}
                        </span>
                        {!n.is_read && (
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: 9999,
                              background: 'var(--accent)',
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                      {n.message && (
                        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.45 }}>
                          {n.message}
                        </p>
                      )}
                      {n.created_at && (
                        <span style={{ fontSize: 11, color: 'var(--text-light)', display: 'block', marginTop: 4 }}>
                          {formatTimeAgoWib(n.created_at)} WIB
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </BottomSheetModal>
    </>
  );
}
