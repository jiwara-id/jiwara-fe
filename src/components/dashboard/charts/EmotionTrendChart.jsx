import { addDaysKey } from '../../../service/moodService';

const DAY_SHORT = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];

export default function EmotionTrendChart({ logs, todayKey, loading }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = addDaysKey(todayKey, i - 6);
    return { key, log: logs[key] || null };
  });

  const filled = days.filter((d) => d.log);
  const avg = filled.length
    ? Math.round(filled.reduce((s, d) => s + d.log.score, 0) / filled.length)
    : null;
  const peakKey = filled.reduce(
    (best, cur) => (cur.log.score > (best?.log.score ?? -1) ? cur : best),
    null
  )?.key;

  return (
    <section className="jw-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h2 className="jw-section-title">Tren 7 hari terakhir</h2>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {loading
              ? 'Memuat data suasana hati…'
              : avg !== null
                ? `Rata-rata ${avg}/100 · ${filled.length} hari tercatat`
                : 'Belum ada catatan dalam 7 hari terakhir.'}
          </p>
        </div>
        <span className="jw-badge sage">
          {avg === null ? 'Mulai check-in' : avg >= 60 ? 'Minggu ini · stabil' : 'Minggu ini · butuh jeda'}
        </span>
      </div>

      <div className="jw-bars-7" style={{ height: 100 }}>
        {days.map((d) => {
          const dayIdx = new Date(`${d.key}T00:00:00Z`).getUTCDay();
          const pct = d.log ? Math.max(20, d.log.score) : 14;
          return (
            <div key={d.key} className="jw-bar-col" title={d.log ? `${d.log.mood} · ${d.log.score}/100` : 'Belum diisi'}>
              <div
                className={`jw-bar-pill ${d.key === peakKey ? 'peak' : ''}`}
                style={{
                  maxWidth: 26,
                  height: `${pct}%`,
                  opacity: d.log ? 1 : 0.4,
                }}
              />
              <span className="jw-bar-day">{DAY_SHORT[dayIdx]}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
