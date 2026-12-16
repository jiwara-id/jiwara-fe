import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sun, Heart, Cloud, CloudRain, Wind, Zap, AlertCircle, Lock, ArrowRight } from 'lucide-react';
import {
  FACTORS,
  intensityLabel,
  formatWibTime,
  getMoodFeedback,
  requestMoodFeedback,
  wibDateKey,
} from '../../../service/moodService';
import { useToast } from '../../../context/ToastContext';

const MOOD_OPTIONS = [
  { id: 'Sangat Baik', label: 'Senang', icon: Sun, bg: '#FAF6EF' },
  { id: 'Tenang', label: 'Tenang', icon: Heart, bg: '#C9DCCF' },
  { id: 'Biasa', label: 'Biasa', icon: Cloud, bg: '#FAF6EF' },
  { id: 'Sedih', label: 'Sedih', icon: CloudRain, bg: '#EAF1EA' },
  { id: 'Cemas', label: 'Berat', icon: Wind, bg: '#F6E3D8' },
  { id: 'Lelah', label: 'Lelah', icon: Zap, bg: '#F6E3D8' },
];

function MoodFeedbackBlock({ feedback, loading, error, onRequest, onOpenCrisis }) {
  if (loading) {
    return (
      <div style={{ background: 'var(--bg-page)', border: '1px solid var(--border-color)', borderRadius: 16, padding: 16 }}>
        <span className="jw-kicker">Untukmu</span>
        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6 }}>
          Menyusun feedback dari catatanmu...
        </p>
        <div className="jw-skeleton" style={{ height: 10, marginTop: 10 }} />
        <div className="jw-skeleton" style={{ height: 10, width: '78%', marginTop: 6 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="jw-alert error">
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </span>
        <button type="button" style={{ fontWeight: 700, textDecoration: 'underline' }} onClick={onRequest}>
          Coba lagi
        </button>
      </div>
    );
  }

  if (!feedback) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button
          type="button"
          className="jw-btn-secondary jw-btn-sm"
          style={{ alignSelf: 'flex-start' }}
          onClick={onRequest}
        >
          Minta feedback untuk check-in ini
        </button>
        <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
          Feedback dibuat dari mood, intensitas, pemicu, dan catatanmu.
        </span>
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--bg-page)', border: '1px solid var(--border-color)', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <span className="jw-kicker">Untukmu</span>
        <p style={{ marginTop: 6, fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-main)' }}>{feedback.ringkasan}</p>
      </div>

      <div>
        <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
          Langkah kecil hari ini
        </span>
        <p style={{ marginTop: 2, fontSize: 13, lineHeight: 1.6, color: 'var(--text-main)' }}>{feedback.saran}</p>
      </div>

      {feedback.pertanyaan_refleksi && (
        <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--text-muted)', fontStyle: 'italic' }}>
          {feedback.pertanyaan_refleksi}
        </p>
      )}

      {feedback.mode === 'care' && (
        <div className="jw-alert warning">
          <span>Kalau terasa berat, kamu bisa bicara dengan orang yang siap membantu sekarang.</span>
          <button type="button" style={{ fontWeight: 700, textDecoration: 'underline', whiteSpace: 'nowrap' }} onClick={onOpenCrisis}>
            Bantuan krisis
          </button>
        </div>
      )}

      <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
        {feedback.source === 'fallback'
          ? 'Disusun dari panduan Jiwara karena layanan AI sedang tidak tersedia. Bukan pengganti psikolog.'
          : 'Dibantu AI, bukan pengganti psikolog.'}
      </span>
    </div>
  );
}

export default function MoodCheckInCard({
  todayLog,
  loading = false,
  onSave,
  initialMood = 'Tenang',
  showCalendarLink = false,
  compact = false,
}) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [selectedMood, setSelectedMood] = useState(initialMood);
  const [prevInitialMood, setPrevInitialMood] = useState(initialMood);
  const [intensity, setIntensity] = useState(3);
  const [selectedFactors, setSelectedFactors] = useState([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedbackById, setFeedbackById] = useState({});
  const [feedbackErrorById, setFeedbackErrorById] = useState({});
  const [feedbackLoadingId, setFeedbackLoadingId] = useState(null);
  const [localLog, setLocalLog] = useState(null);
  const [sessionDateKey] = useState(() => wibDateKey());
  const activeLog = todayLog ?? (localLog?.dateKey === sessionDateKey ? localLog : null);
  const todayLogId = activeLog?.id ?? null;

  useEffect(() => {
    if (!todayLogId) return undefined;
    let cancelled = false;
    getMoodFeedback(todayLogId)
      .then((data) => {
        if (cancelled) return;
        // Hasil generate yang sudah ada tidak boleh ditimpa nilai kosong dari GET.
        setFeedbackById((prev) => (prev[todayLogId] ? prev : { ...prev, [todayLogId]: data }));
      })
      .catch((err) => {
        if (cancelled) return;
        setFeedbackErrorById((prev) => ({
          ...prev,
          [todayLogId]: err.message || 'Gagal memuat feedback.',
        }));
      });
    return () => {
      cancelled = true;
    };
  }, [todayLogId]);

  const loadFeedback = async (moodId) => {
    if (!moodId) return;
    setFeedbackLoadingId(moodId);
    setFeedbackErrorById((prev) => ({ ...prev, [moodId]: '' }));
    try {
      const data = await requestMoodFeedback(moodId);
      setFeedbackById((prev) => ({ ...prev, [moodId]: data }));
    } catch (err) {
      setFeedbackErrorById((prev) => ({
        ...prev,
        [moodId]: err.message || 'Gagal membuat feedback. Coba lagi nanti.',
      }));
    } finally {
      setFeedbackLoadingId(null);
    }
  };

  const feedback = todayLogId ? feedbackById[todayLogId] ?? null : null;
  const feedbackError = todayLogId ? feedbackErrorById[todayLogId] ?? '' : '';
  const feedbackLoading =
    Boolean(todayLogId) &&
    (feedbackLoadingId === todayLogId ||
      (!(todayLogId in feedbackById) && !(todayLogId in feedbackErrorById)));

  if (initialMood && initialMood !== prevInitialMood) {
    setPrevInitialMood(initialMood);
    setSelectedMood(initialMood);
  }

  const locked = Boolean(activeLog);
  const shownMood = locked ? activeLog.mood : selectedMood;
  const shownIntensity = locked ? activeLog.intensity : intensity;
  const shownFactors = locked ? activeLog.factors : selectedFactors;

  const toggleFactor = (factor) => {
    setSelectedFactors((prev) =>
      prev.includes(factor) ? prev.filter((f) => f !== factor) : [...prev, factor]
    );
  };

  const handleSaveClick = async () => {
    if (!onSave || saving) return;
    setSaving(true);
    setError('');
    try {
      const saved = await onSave({ mood: selectedMood, intensity, factors: selectedFactors, note });
      if (saved) setLocalLog(saved);
      showToast('Check-in mood hari ini tersimpan.');
      if (saved?.id) loadFeedback(saved.id);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan catatan mood.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={compact ? '' : 'jw-card'}>
      {!compact && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
          <div>
            <span className="jw-kicker">CHECK-IN HARI INI</span>
            <h2 className="jw-display" style={{ fontSize: 20, marginTop: 4 }}>
              {locked ? 'Perasaanmu hari ini tercatat' : 'Pilih yang paling mendekati'}
            </h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
              {locked
                ? `Tercatat pukul ${formatWibTime(activeLog.timestamp)}. Kamu bisa mencatat lagi besok.`
                : 'Tidak ada jawaban salah. Dengarkan perasaanmu pelan-pelan.'}
            </p>
          </div>
          <span className={`jw-badge ${locked ? 'sage' : 'clay'}`}>
            {locked ? 'Tercatat' : 'Harian'}
          </span>
        </div>
      )}

      {loading ? (
        <div className="jw-skeleton" style={{ height: 180 }} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Mood circles */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(56px, 1fr))',
              gap: 10,
            }}
          >
            {MOOD_OPTIONS.map((m, idx) => {
              const Icon = m.icon;
              const isSelected = shownMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={locked}
                  onClick={() => setSelectedMood(m.id)}
                  aria-pressed={isSelected}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 2px',
                    opacity: locked && !isSelected ? 0.5 : 1,
                  }}
                >
                  <span
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: '9999px',
                      background: idx % 2 === 0 ? '#EAF1EA' : '#F6E3D8',
                      border: isSelected ? '2px solid #4F7259' : '1px solid var(--border-color)',
                      color: isSelected ? '#4F7259' : 'var(--text-main)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'transform 160ms ease, border-color 160ms ease',
                      transform: isSelected ? 'scale(1.06)' : 'none',
                    }}
                  >
                    <Icon size={21} />
                  </span>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Intensity Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>Intensitas</span>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}>
                {intensityLabel(shownIntensity)}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              value={shownIntensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="jw-slider"
              disabled={locked}
              aria-label="Intensitas emosi"
            />
          </div>

          {/* Trigger Chips */}
          <div>
            <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8 }}>
              Pemicu
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {FACTORS.map((factor, idx) => {
                const isSelected = shownFactors.includes(factor);
                return (
                  <button
                    key={factor}
                    type="button"
                    disabled={locked}
                    onClick={() => toggleFactor(factor)}
                    aria-pressed={isSelected}
                    className={`jw-chip-soft ${idx % 2 === 1 ? 'clay' : ''} ${isSelected ? 'selected' : ''}`}
                  >
                    {factor}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div>
            <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8 }}>
              Catatan
            </span>
            {locked ? (
              <div
                style={{
                  background: 'var(--bg-page)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  fontStyle: activeLog.note ? 'normal' : 'italic',
                }}
              >
                {activeLog.note ? `“${activeLog.note}”` : 'Tidak ada catatan tambahan hari ini.'}
              </div>
            ) : (
              <textarea
                className="jw-textarea"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tulis apa yang membuatmu merasa begitu…"
              />
            )}
          </div>

          {locked && activeLog && (
            <MoodFeedbackBlock
              feedback={feedback}
              loading={feedbackLoading}
              error={feedbackError}
              onRequest={() => loadFeedback(todayLogId)}
              onOpenCrisis={() => navigate('/krisis')}
            />
          )}

          {error && (
            <div className="jw-alert error">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </span>
            </div>
          )}

          {/* Action */}
          {locked ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                <Lock size={14} color="#4F7259" />
                <span>Tersimpan aman di akunmu</span>
              </span>
              {showCalendarLink && (
                <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={() => navigate('/mood')}>
                  <span>Lihat kalender</span>
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          ) : (
            <div>
              <button
                type="button"
                className="jw-btn-primary"
                style={{ width: '100%' }}
                onClick={handleSaveClick}
                disabled={saving}
              >
                <span>{saving ? 'Menyimpan…' : 'Simpan check-in'}</span>
              </button>
              <p style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--text-light)', marginTop: 8 }}>
                Check-in hanya kamu yang dapat melihatnya.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
