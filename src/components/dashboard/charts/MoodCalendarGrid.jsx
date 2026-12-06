import { ChevronLeft, ChevronRight } from 'lucide-react';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAY_NAMES = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];
const pad = (n) => String(n).padStart(2, '0');

export default function MoodCalendarGrid({
  year,
  month,
  logs,
  loading,
  todayKey,
  onPrevMonth,
  onNextMonth,
  onSelectDay,
}) {
  const monthKey = `${year}-${pad(month + 1)}`;
  const isCurrentOrFutureMonth = monthKey >= todayKey.slice(0, 7);

  // Monday-first index (0=Sen .. 6=Min) matching FigCraft screen 25
  const rawDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const firstDayOffset = (rawDay + 6) % 7;
  const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  return (
    <div className="jw-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
        <h2 className="jw-section-title">Kalender mood</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>
            {MONTH_NAMES[month]} {year}
          </span>
          <button
            type="button"
            className="jw-icon-btn"
            style={{ width: 32, height: 32, minWidth: 32, minHeight: 32 }}
            onClick={onPrevMonth}
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            className="jw-icon-btn"
            style={{ width: 32, height: 32, minWidth: 32, minHeight: 32 }}
            onClick={onNextMonth}
            disabled={isCurrentOrFutureMonth}
            aria-label="Bulan berikutnya"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center', marginBottom: 6 }}>
        {DAY_NAMES.map((d, i) => (
          <span key={i} style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-light)' }}>
            {d}
          </span>
        ))}
      </div>

      {loading ? (
        <div className="jw-skeleton" style={{ height: 180 }} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} style={{ height: 34 }} />
          ))}

          {Array.from({ length: totalDays }).map((_, i) => {
            const day = i + 1;
            const dateKey = `${monthKey}-${pad(day)}`;
            const log = logs[dateKey];
            const isToday = dateKey === todayKey;

            let bg = 'var(--bg-page)';
            let color = 'var(--text-light)';
            let border = '1px solid transparent';

            if (log) {
              if (log.type === 'Berat') {
                bg = '#F6E3D8';
                color = '#C4704F';
              } else if (log.type === 'Tenang') {
                bg = '#EAF1EA';
                color = '#4F7259';
                border = '1px solid #C9DCCF';
              } else {
                bg = '#EAF1EA';
                color = '#4F7259';
              }
            }
            if (isToday) {
              bg = '#4F7259';
              color = '#FFFFFF';
              border = '1px solid #4F7259';
            }

            return (
              <button
                key={dateKey}
                type="button"
                disabled={!log}
                onClick={() => log && onSelectDay(dateKey)}
                title={log ? `${log.mood} (${log.intensity}/5)` : undefined}
                style={{
                  height: 34,
                  borderRadius: 9,
                  background: bg,
                  color,
                  border,
                  fontSize: 12,
                  fontWeight: log || isToday ? 700 : 500,
                  cursor: log ? 'pointer' : 'default',
                }}
              >
                {day}
              </button>
            );
          })}
        </div>
      )}

      <div
        style={{
          marginTop: 14,
          paddingTop: 12,
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          fontSize: 11.5,
          color: 'var(--text-muted)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: '#4F7259' }} />
          Tenang
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: '#C9DCCF' }} />
          Biasa / Sedih
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: '#F6E3D8' }} />
          Berat
        </span>
      </div>
    </div>
  );
}
