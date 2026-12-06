import { Clock, BookOpen } from 'lucide-react';
import BottomSheetModal from '../../common/BottomSheetModal';
import { formatWibTime, intensityLabel } from '../../../service/moodService';

const formatDay = (dateKey) =>
  new Date(`${dateKey}T00:00:00Z`).toLocaleDateString('id-ID', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export default function MoodDetailModal({ log, reflections = [], onClose }) {
  if (!log) return null;

  return (
    <BottomSheetModal
      isOpen={Boolean(log)}
      onClose={onClose}
      title={log.mood}
      subtitle={formatDay(log.dateKey)}
      maxWidth={520}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="jw-badge sage">{intensityLabel(log.intensity)}</span>
          <span className="jw-badge cream">
            <Clock size={12} /> {formatWibTime(log.timestamp)}
          </span>
        </div>

        {log.factors?.length > 0 && (
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Pemicu</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {log.factors.map((f) => (
                <span key={f} className="jw-chip-soft">{f}</span>
              ))}
            </div>
          </div>
        )}

        <div>
          <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Catatan mood</div>
          <div
            style={{
              background: 'var(--bg-page)',
              border: '1px solid var(--border-color)',
              borderRadius: 12,
              padding: '12px 14px',
              fontSize: 13.5,
              color: log.note ? 'var(--text-main)' : 'var(--text-light)',
            }}
          >
            {log.note ? `“${log.note}”` : 'Tidak ada catatan pada hari ini.'}
          </div>
        </div>

        {reflections.length > 0 && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>
              <BookOpen size={14} color="#4F7259" />
              <span>Refleksi hari itu</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {reflections.map((r) => (
                <div key={r.id_journal} className="jw-card-sm">
                  {r.judul && (
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>
                      {r.judul}
                    </div>
                  )}
                  <p style={{ fontSize: 13, color: 'var(--text-main)', lineHeight: 1.5 }}>{r.isi}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <button type="button" className="jw-btn-primary" onClick={onClose}>
          Tutup
        </button>
      </div>
    </BottomSheetModal>
  );
}
