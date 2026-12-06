import { Video, MapPin, ArrowRight } from 'lucide-react';
import { formatEventTime, formatPrice } from '../../service/eventService';

const STATUS_LABEL = { DRAFT: 'Draf', CANCELLED: 'Dibatalkan', COMPLETED: 'Selesai' };

function actionLabel(event, adminMode) {
  if (adminMode) return { label: 'Kelola', isPrimary: false };
  if (event.status_pendaftaran_saya === 'ATTENDED') return { label: 'Hadir ✓', isPrimary: false };
  if (event.status_pendaftaran_saya === 'REGISTERED') return { label: 'Terdaftar ✓', isPrimary: false };
  if (event.status === 'CANCELLED') return { label: 'Dibatalkan', isPrimary: false };
  if (event.sisa_kursi === 0) return { label: 'Penuh', isPrimary: false };
  if (!event.pendaftaran_dibuka) return { label: 'Ditutup', isPrimary: false };
  return { label: 'Lihat detail', isPrimary: false };
}

export default function EventCard({ event, onOpen, adminMode = false, warm = false }) {
  const { label } = actionLabel(event, adminMode);
  const d = new Date(event.tanggal_mulai);
  const dayNum = d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit' });
  const monStr = d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', month: 'short' }).toUpperCase();

  return (
    <article
      className="jw-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 14,
        cursor: 'pointer',
      }}
      onClick={() => onOpen(event)}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <div className={`jw-date-box ${warm ? 'clay' : ''}`}>
          <span className="jw-date-box-day">{dayNum}</span>
          <span className="jw-date-box-mon">{monStr}</span>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
            <span className={`jw-badge ${event.type === 'ONLINE' ? 'sage' : 'clay'}`}>
              {event.type === 'ONLINE' ? <><Video size={11} /> Online</> : <><MapPin size={11} /> Tatap muka</>}
            </span>
            {STATUS_LABEL[event.status] && (
              <span className="jw-badge cream">{STATUS_LABEL[event.status]}</span>
            )}
          </div>

          <h3 className="jw-display" style={{ fontSize: 16, lineHeight: 1.3 }}>
            {event.judul}
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            {formatEventTime(event.tanggal_mulai, event.tanggal_selesai)} ·{' '}
            {event.type === 'ONLINE' ? 'Zoom / Online' : event.lokasi || 'Lokasi menyusul'}
          </p>
        </div>
      </div>

      <div style={{ height: 1, background: 'var(--border-color)' }} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--primary)' }}>
            {formatPrice(event.harga)}
          </span>
          <span className="jw-badge cream">
            {event.sisa_kursi === null
              ? `${event.jumlah_peserta} peserta`
              : event.sisa_kursi === 0
                ? 'Penuh'
                : `Tersisa ${event.sisa_kursi}`}
          </span>
        </div>

        <button
          type="button"
          className="jw-btn-secondary jw-btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(event);
          }}
        >
          <span>{label}</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </article>
  );
}
