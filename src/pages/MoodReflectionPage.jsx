import { useEffect, useState } from 'react';
import { Calendar, Flame, AlertCircle, ArrowRight } from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import MoodCheckInCard from '../components/dashboard/cards/MoodCheckInCard';
import MoodCalendarGrid from '../components/dashboard/charts/MoodCalendarGrid';
import EmotionTrendChart from '../components/dashboard/charts/EmotionTrendChart';
import MoodDetailModal from '../components/dashboard/modals/MoodDetailModal';
import BottomSheetModal from '../components/common/BottomSheetModal';
import {
  addDaysKey,
  getMoodLogs,
  getReflections,
  promptOfTheDay,
  saveReflection,
  saveTodayMood,
  summarize,
  wibDateKey,
} from '../service/moodService';
import { useToast } from '../context/ToastContext';

const pad = (n) => String(n).padStart(2, '0');
const lastDayOfMonth = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

export default function MoodReflectionPage() {
  const { showToast } = useToast();
  const [todayKey] = useState(() => wibDateKey());
  const [question] = useState(() => promptOfTheDay());
  const [view, setView] = useState(() => ({
    year: Number(todayKey.slice(0, 4)),
    month: Number(todayKey.slice(5, 7)) - 1,
  }));
  const [monthLogs, setMonthLogs] = useState({});
  const [trendLogs, setTrendLogs] = useState({});
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [detail, setDetail] = useState(null);
  const [calModalOpen, setCalModalOpen] = useState(false);

  const [reflectionText, setReflectionText] = useState('');
  const [savingReflection, setSavingReflection] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const monthKey = `${view.year}-${pad(view.month + 1)}`;
    getMoodLogs(`${monthKey}-01`, `${monthKey}-${pad(lastDayOfMonth(view.year, view.month))}`)
      .then((logs) => {
        if (!cancelled) {
          setMonthLogs(logs);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingMonth(false);
      });
    return () => {
      cancelled = true;
    };
  }, [view, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    getMoodLogs(addDaysKey(todayKey, -59), todayKey)
      .then((logs) => {
        if (!cancelled) setTrendLogs(logs);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingTrend(false);
      });
    return () => {
      cancelled = true;
    };
  }, [todayKey, reloadKey]);

  const changeMonth = (delta) => {
    setLoadingMonth(true);
    setView(({ year, month }) => {
      const d = new Date(Date.UTC(year, month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const handleSaveMood = async (data) => {
    const log = await saveTodayMood(data);
    // Reload kalender dan tren tanpa mengosongkan kartu, supaya feedback
    // yang baru diminta tetap terlihat.
    setReloadKey((k) => k + 1);
    return log;
  };

  const handleSaveReflection = async (e) => {
    e.preventDefault();
    if (!reflectionText.trim() || savingReflection) return;
    setSavingReflection(true);
    try {
      await saveReflection(question, reflectionText);
      setReflectionText('');
      showToast('Refleksi harianmu tersimpan.');
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan refleksi.', 'error');
    } finally {
      setSavingReflection(false);
    }
  };

  const handleSelectDay = (dateKey) => {
    const log = monthLogs[dateKey];
    if (!log) return;
    setDetail({ log, reflections: [] });
    getReflections(dateKey, dateKey)
      .then((reflections) => setDetail((d) => (d?.log.dateKey === dateKey ? { ...d, reflections } : d)))
      .catch(() => {});
  };

  const summary = summarize(trendLogs, todayKey);
  const todayLog = monthLogs[todayKey] || trendLogs[todayKey] || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Mood & Refleksi"
        subtitle="Kenali ritme batinmu, satu hari satu cerita."
        rightAction={
          <button
            type="button"
            className="jw-icon-btn"
            onClick={() => setCalModalOpen(true)}
            aria-label="Lihat kalender mood"
            title="Kalender mood"
          >
            <Calendar size={18} />
          </button>
        }
      />

      <main className="jw-content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Streak Banner */}
          <div
            className="jw-card-sage"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              padding: '16px 20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Flame size={22} color="#4F7259" />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>
                  {summary.streak} hari beruntun mencatat rasa
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  Teruskan, sekecil apa pun itu berarti.
                  {summary.weekly.average !== null && ` Rata-rata minggu ini ${summary.weekly.average}/100.`}
                </div>
              </div>
            </div>
            <span className="jw-badge" style={{ background: '#FFFFFF', color: 'var(--primary)' }}>
              {summary.weekly.filledDays}/7 hari minggu ini
            </span>
          </div>

          {error && (
            <div className="jw-alert error">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </span>
              <button
                type="button"
                style={{ fontWeight: 700, textDecoration: 'underline' }}
                onClick={() => setReloadKey((k) => k + 1)}
              >
                Coba lagi
              </button>
            </div>
          )}

          {/* Desktop 2-col: Left Check-in, Right Calendar & Reflection */}
          <div className="jw-two-col">
            <div className="jw-main-col">
              <MoodCheckInCard
                todayLog={todayLog}
                loading={loadingMonth && loadingTrend}
                onSave={handleSaveMood}
              />
            </div>

            <div className="jw-rail-col">
              <MoodCalendarGrid
                year={view.year}
                month={view.month}
                logs={monthLogs}
                loading={loadingMonth}
                todayKey={todayKey}
                onPrevMonth={() => changeMonth(-1)}
                onNextMonth={() => changeMonth(1)}
                onSelectDay={handleSelectDay}
              />

              {/* Refleksi Card */}
              <form className="jw-card" id="refleksi" onSubmit={handleSaveReflection}>
                <span className="jw-badge clay">REFLEKSI</span>
                <h2 className="jw-display" style={{ fontSize: 16, marginTop: 10, lineHeight: 1.4 }}>
                  {question}
                </h2>
                <textarea
                  className="jw-textarea"
                  rows={3}
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                  placeholder="Tulis satu kalimat…"
                  style={{ marginTop: 12 }}
                />
                <button
                  type="submit"
                  disabled={!reflectionText.trim() || savingReflection}
                  style={{
                    marginTop: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 700,
                    color: reflectionText.trim() ? 'var(--primary)' : 'var(--text-light)',
                  }}
                >
                  <span>{savingReflection ? 'Menyimpan…' : 'Simpan refleksi'}</span>
                  <ArrowRight size={14} />
                </button>
              </form>
            </div>
          </div>

          <EmotionTrendChart logs={trendLogs} todayKey={todayKey} loading={loadingTrend} />
        </div>
      </main>

      {/* Mobile calendar quick-peek sheet */}
      <BottomSheetModal
        isOpen={calModalOpen}
        onClose={() => setCalModalOpen(false)}
        title="Kalender mood"
        subtitle="Ketuk tanggal yang terisi untuk melihat detail."
      >
        <MoodCalendarGrid
          year={view.year}
          month={view.month}
          logs={monthLogs}
          loading={loadingMonth}
          todayKey={todayKey}
          onPrevMonth={() => changeMonth(-1)}
          onNextMonth={() => changeMonth(1)}
          onSelectDay={(dateKey) => {
            setCalModalOpen(false);
            handleSelectDay(dateKey);
          }}
        />
      </BottomSheetModal>

      <MoodDetailModal
        log={detail?.log}
        reflections={detail?.reflections || []}
        onClose={() => setDetail(null)}
      />
    </div>
  );
}
