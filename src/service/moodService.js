/**
 * Mood & Refleksi Service
 * Check-in mood harian (/wellness/moods) dan refleksi (/wellness/journals).
 * "Hari" selalu mengacu ke WIB, sama seperti backend.
 */

import { apiRequest, ApiError } from './apiClient';

// --- Pilihan mood (keluarga warna Bumi Hangat: sage, cream, terakota) ---------
export const MOODS = [
  { id: 'Sangat Baik', shortLabel: 'Senang', legend: 'Senang', color: '#FAF6EF', valence: 1 },
  { id: 'Tenang', shortLabel: 'Tenang', legend: 'Tenang', color: '#C9DCCF', valence: 0.6 },
  { id: 'Biasa', shortLabel: 'Biasa', legend: 'Biasa', color: '#FAF6EF', valence: 0 },
  { id: 'Sedih', shortLabel: 'Sedih', legend: 'Sedih', color: '#EAF1EA', valence: -0.7 },
  { id: 'Cemas', shortLabel: 'Berat', legend: 'Berat', color: '#F6E3D8', valence: -0.9 },
  { id: 'Lelah', shortLabel: 'Lelah', legend: 'Berat', color: '#F6E3D8', valence: -0.4 },
];
const MOOD_BY_ID = Object.fromEntries(MOODS.map((m) => [m.id, m]));
export const moodMeta = (mood) => MOOD_BY_ID[mood] || MOOD_BY_ID.Biasa;

export const FACTORS = ['Tidur', 'Kerja', 'Keluarga', 'Kesehatan', 'Relasi'];

export const intensityLabel = (lvl) =>
  ({
    1: 'Samar · 1/5',
    2: 'Ringan · 2/5',
    3: 'Sedang · 3/5',
    4: 'Kuat · 4/5',
    5: 'Sangat kuat · 5/5',
  })[lvl] || 'Sedang · 3/5';

export const moodScore = (mood, intensitas) =>
  Math.round(50 + 50 * moodMeta(mood).valence * (0.4 + 0.6 * (intensitas / 5)));

// --- Tanggal WIB ------------------------------------------------------------
const WIB_MS = 7 * 3600 * 1000;

export const wibDateKey = (value = Date.now()) =>
  new Date(new Date(value).getTime() + WIB_MS).toISOString().slice(0, 10);

export const addDaysKey = (dateKey, days) => {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const timeFmt = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
export const formatWibTime = (iso) => `${timeFmt.format(new Date(iso))} WIB`;

// --- Faktor & catatan disimpan di kolom `catatan` ----------------------------
const FACTOR_PREFIX = 'Faktor: ';

const encodeCatatan = (factors, note) => {
  const lines = [];
  if (factors.length) lines.push(FACTOR_PREFIX + factors.join(', '));
  if (note?.trim()) lines.push(note.trim());
  return lines.length ? lines.join('\n') : null;
};

const decodeCatatan = (catatan) => {
  if (!catatan) return { factors: [], note: '' };
  const [first, ...rest] = catatan.split('\n');
  if (first.startsWith(FACTOR_PREFIX)) {
    return {
      factors: first.slice(FACTOR_PREFIX.length).split(',').map((f) => f.trim()).filter(Boolean),
      note: rest.join('\n').trim(),
    };
  }
  return { factors: [], note: catatan.trim() };
};

const toLog = (entry) => {
  const meta = moodMeta(entry.mood);
  const { factors, note } = decodeCatatan(entry.catatan);
  return {
    id: entry.id_mood_entry,
    dateKey: wibDateKey(entry.created_at),
    mood: entry.mood,
    shortLabel: meta.shortLabel,
    type: meta.legend,
    color: meta.color,
    intensity: entry.intensitas,
    score: moodScore(entry.mood, entry.intensitas),
    factors,
    note,
    timestamp: entry.created_at,
  };
};

// --- API --------------------------------------------------------------------

export const getMoodLogs = async (dari, sampai) => {
  const rows = await apiRequest(`/wellness/moods?limit=100&dari=${dari}&sampai=${sampai}`);
  const logs = {};
  rows.forEach((row) => {
    const log = toLog(row);
    logs[log.dateKey] = log;
  });
  return logs;
};

export const getTodayMood = async () => {
  const today = wibDateKey();
  const logs = await getMoodLogs(today, today);
  return logs[today] || null;
};

export const saveTodayMood = async ({ mood, intensity, factors = [], note = '' }) => {
  try {
    const entry = await apiRequest('/wellness/moods', {
      method: 'POST',
      body: { mood, intensitas: intensity, catatan: encodeCatatan(factors, note) },
    });
    return toLog(entry);
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      throw new ApiError('Kamu sudah mencatat mood hari ini. Setiap hari hanya dapat diisi 1 kali.', 409);
    }
    throw err;
  }
};

// --- Feedback AI setelah check-in -------------------------------------------
// Feedback digenerate sekali per check-in (POST) lalu di-cache di backend.
// GET hanya membaca hasil yang sudah ada, tanpa memanggil Gemini.

export const getMoodFeedback = async (moodId) => {
  try {
    return await apiRequest(`/wellness/moods/${moodId}/feedback`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
};

export const requestMoodFeedback = (moodId) =>
  apiRequest(`/wellness/moods/${moodId}/feedback`, { method: 'POST' });

// --- Refleksi (jurnal) ------------------------------------------------------

export const REFLECTION_PROMPTS = [
  'Apa satu hal kecil yang kamu syukuri hari ini?',
  'Apa satu hal yang membuatmu merasa cukup hari ini?',
  'Momen apa hari ini yang ingin kamu ingat lebih lama?',
  'Apa yang sedang kamu butuhkan dari dirimu sendiri saat ini?',
  'Siapa yang membuat harimu sedikit lebih ringan, dan mengapa?',
  'Emosi apa yang paling sering muncul hari ini? Apa pesannya untukmu?',
  'Langkah kecil apa yang bisa kamu lakukan besok untuk merawat diri?',
];

export const promptOfTheDay = () => {
  const dayNumber = Math.floor(new Date(`${wibDateKey()}T00:00:00Z`).getTime() / 86400000);
  return REFLECTION_PROMPTS[dayNumber % REFLECTION_PROMPTS.length];
};

export const saveReflection = async (question, text) =>
  apiRequest('/wellness/journals', {
    method: 'POST',
    body: { judul: question.slice(0, 150), isi: text.trim() },
  });

export const getReflections = async (dari, sampai) =>
  apiRequest(`/wellness/journals?limit=100&dari=${dari}&sampai=${sampai}`);

// --- Ringkasan untuk Dashboard ------------------------------------------------

const average = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

export const summarize = (logs, todayKey = wibDateKey()) => {
  const days = Array.from({ length: 7 }, (_, i) => addDaysKey(todayKey, i - 6));
  const prevDays = Array.from({ length: 7 }, (_, i) => addDaysKey(todayKey, i - 13));

  const thisWeek = days.map((d) => logs[d]).filter(Boolean);
  const prevWeek = prevDays.map((d) => logs[d]).filter(Boolean);
  const avg = average(thisWeek.map((l) => l.score));
  const prevAvg = average(prevWeek.map((l) => l.score));

  const counts = {};
  [...thisWeek].reverse().forEach((l) => {
    counts[l.mood] = (counts[l.mood] || 0) + 1;
  });
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  let streak = 0;
  let cursor = logs[todayKey] ? todayKey : addDaysKey(todayKey, -1);
  while (logs[cursor]) {
    streak += 1;
    cursor = addDaysKey(cursor, -1);
  }

  return {
    weekly: {
      average: avg === null ? null : Math.round(avg),
      delta: avg !== null && prevAvg !== null ? Math.round(avg - prevAvg) : null,
      dominant,
      filledDays: thisWeek.length,
      series: days.map((d) => ({ dateKey: d, score: logs[d]?.score ?? null, mood: logs[d]?.mood ?? null })),
    },
    streak,
  };
};
