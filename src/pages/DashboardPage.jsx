import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Smile,
  Stethoscope,
  BookOpen,
  PhoneCall,
  Sun,
  Heart,
  Cloud,
  CloudRain,
  Wind,
  ArrowRight,
  Flame,
  Calendar,
  CalendarCheck,
  MessageCircle,
  Users,
  Wallet,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import MoodCheckInCard from '../components/dashboard/cards/MoodCheckInCard';
import BottomSheetModal from '../components/common/BottomSheetModal';
import {
  addDaysKey,
  getMoodLogs,
  saveTodayMood,
  summarize,
  wibDateKey,
  moodMeta,
} from '../service/moodService';
import { formatAppointmentRange, listMyAppointments } from '../service/appointmentService';
import { getMyPsychologistProfile, listPublishedPsychologists } from '../service/psychologistService';
import { formatRupiah, netForPsychologist } from '../service/paymentService';

const HISTORY_DAYS = 60;
const DAY_LETTERS = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];

const HERO_MOODS = [
  { id: 'Sangat Baik', label: 'Senang', icon: Sun, bg: '#FAF6EF' },
  { id: 'Tenang', label: 'Tenang', icon: Heart, bg: '#C9DCCF' },
  { id: 'Biasa', label: 'Biasa', icon: Cloud, bg: '#FAF6EF' },
  { id: 'Sedih', label: 'Sedih', icon: CloudRain, bg: '#C9DCCF' },
  { id: 'Cemas', label: 'Berat', icon: Wind, bg: '#FAF6EF' },
];

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour >= 3 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

const initialOf = (name = '') => (name.trim()[0] || 'A').toUpperCase();

function PsychologistDashboard({ user }) {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [practiceProfile, setPracticeProfile] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listMyAppointments().catch(() => []),
      getMyPsychologistProfile().catch(() => null),
    ])
      .then(([rows, profile]) => {
        if (cancelled) return;
        setAppointments(rows || []);
        setPracticeProfile(profile || null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = user?.name ? user.name.split(' ')[0] : 'Psikolog';
  const greeting = getTimeGreeting();
  const now = Date.now();
  const upcoming = appointments
    .filter((a) => ['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.tanggal_selesai).getTime() > now)
    .sort((a, b) => new Date(a.tanggal_mulai) - new Date(b.tanggal_mulai))[0];

  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length;
  const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const tarifSesi = Number(practiceProfile?.tarif_sesi) || 0;
  const netPerSesi = netForPsychologist(tarifSesi);
  const totalPendapatan = completedCount * netPerSesi;

  const upcomingDate = upcoming ? new Date(upcoming.tanggal_mulai) : null;
  const aptDay = upcomingDate ? upcomingDate.toLocaleDateString('id-ID', { day: '2-digit' }) : '';
  const aptMon = upcomingDate ? upcomingDate.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase() : '';
  const counterpartName = upcoming ? upcoming.klien?.nama_lengkap || 'Klien' : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Ruang Praktik"
        subtitle={`${greeting}, ${firstName}`}
        showNotificationBtn
      />

      <main className="jw-content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Hero Practice Card */}
          <section className="jw-hero-card">
            <div className="jw-hero-top">
              <span className="jw-hero-kicker">RINGKASAN PRAKTIK</span>
              <span className="jw-streak-pill">
                <CalendarCheck size={13} />
                <span>
                  {pendingCount > 0 ? `${pendingCount} permintaan menunggu` : 'Praktik aktif'}
                </span>
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 20,
                flexWrap: 'wrap',
                position: 'relative',
                zIndex: 1,
              }}
            >
              <div style={{ flex: '1 1 320px' }}>
                <h2 className="jw-hero-heading">
                  {upcoming ? 'Sesi terdekat menantimu.' : 'Siap mendampingi klien hari ini.'}
                </h2>
                <p style={{ fontSize: 13.5, color: 'var(--primary-border)', marginTop: 6 }}>
                  {upcoming
                    ? `Sesi dengan ${counterpartName} (${formatAppointmentRange(upcoming.tanggal_mulai, upcoming.tanggal_selesai)}).`
                    : 'Pantau permintaan janji temu, balas pesan klien, dan kelola jadwal praktikmu di sini.'}
                </p>
              </div>

              <button
                type="button"
                className="jw-btn-secondary"
                style={{
                  background: '#FAF6EF',
                  borderColor: 'transparent',
                  minWidth: 180,
                }}
                onClick={() => navigate('/janji-temu')}
              >
                <span>Kelola janji temu</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>

          {/* Akses Cepat sesuai menu sidebar Psikolog */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 className="jw-section-title">Akses cepat</h2>
            </div>
            <div className="jw-quick-grid">
              <button type="button" className="jw-quick-tile" onClick={() => navigate('/janji-temu')}>
                <CalendarCheck size={21} color="#4F7259" />
                <span>Janji Temu</span>
              </button>
              <button type="button" className="jw-quick-tile" onClick={() => navigate('/pesan')}>
                <MessageCircle size={21} color="#4F7259" />
                <span>Pesan</span>
              </button>
              <button type="button" className="jw-quick-tile" onClick={() => navigate('/komunitas')}>
                <Users size={21} color="#4F7259" />
                <span>Komunitas</span>
              </button>
              <button type="button" className="jw-quick-tile" onClick={() => navigate('/profil-praktik')}>
                <Stethoscope size={21} color="#4F7259" />
                <span>Profil Praktik</span>
              </button>
            </div>
          </section>

          {/* Middle Two-Column Row: Ringkasan Janji Temu + Jadwal Terdekat */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 16,
            }}
          >
            <section className="jw-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 className="jw-section-title">Pendapatan praktik</h2>
                <button
                  type="button"
                  onClick={() => navigate('/profil-praktik')}
                  style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}
                >
                  Atur tarif
                </button>
              </div>

              {loadingSession ? (
                <div className="jw-skeleton" style={{ height: 96 }} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Estimasi bersih ({completedCount} sesi selesai)
                      </span>
                      <div className="jw-display" style={{ fontSize: 28, color: 'var(--primary)', marginTop: 2 }}>
                        {formatRupiah(totalPendapatan)}
                      </div>
                    </div>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: 'var(--primary-light)',
                        color: 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Wallet size={20} />
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-color)',
                    }}
                  >
                    <span>
                      Tarif sesi: <strong style={{ color: 'var(--text-main)' }}>{tarifSesi > 0 ? formatRupiah(tarifSesi) : 'Gratis'}</strong>
                    </span>
                    <span>
                      Terima bersih: <strong style={{ color: 'var(--text-main)' }}>{formatRupiah(netPerSesi)}</strong> / sesi
                    </span>
                  </div>
                </div>
              )}
            </section>

            <section className="jw-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 className="jw-section-title">Ringkasan janji temu</h2>
                <button
                  type="button"
                  onClick={() => navigate('/janji-temu')}
                  style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}
                >
                  Lihat semua
                </button>
              </div>

              {loadingSession ? (
                <div className="jw-skeleton" style={{ height: 96 }} />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  <div style={{ background: 'var(--bg-page)', borderRadius: 12, padding: '12px 10px', textAlign: 'center' }}>
                    <div className="jw-display" style={{ fontSize: 26, color: 'var(--accent)' }}>{pendingCount}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Menunggu</div>
                  </div>
                  <div style={{ background: 'var(--bg-page)', borderRadius: 12, padding: '12px 10px', textAlign: 'center' }}>
                    <div className="jw-display" style={{ fontSize: 26, color: 'var(--primary)' }}>{confirmedCount}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Terkonfirmasi</div>
                  </div>
                  <div style={{ background: 'var(--bg-page)', borderRadius: 12, padding: '12px 10px', textAlign: 'center' }}>
                    <div className="jw-display" style={{ fontSize: 26, color: 'var(--text-main)' }}>{completedCount}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>Selesai</div>
                  </div>
                </div>
              )}
            </section>

            <section className="jw-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 className="jw-section-title">Jadwal terdekat</h2>
                <button
                  type="button"
                  onClick={() => navigate('/janji-temu')}
                  style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}
                >
                  Lihat
                </button>
              </div>

              {loadingSession ? (
                <div className="jw-skeleton" style={{ height: 96 }} />
              ) : upcoming ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div className="jw-date-box">
                    <span className="jw-date-box-day">{aptDay}</span>
                    <span className="jw-date-box-mon">{aptMon}</span>
                  </div>

                  <div style={{ flex: 1, minWidth: 150 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                      {counterpartName}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      {formatAppointmentRange(upcoming.tanggal_mulai, upcoming.tanggal_selesai)}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 2 }}>
                      {upcoming.type === 'ONLINE' ? 'Video / Online' : 'Tatap muka'} ·{' '}
                      {upcoming.status === 'CONFIRMED' ? 'Terkonfirmasi' : 'Menunggu'}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="jw-btn-primary jw-btn-sm"
                    onClick={() => navigate('/janji-temu')}
                  >
                    {upcoming.status === 'CONFIRMED' ? 'Detail' : 'Lihat'}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: 'var(--primary-light)',
                        color: 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Calendar size={20} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>Belum ada sesi terjadwal</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Pastikan jadwal praktik mingguanmu aktif agar klien bisa memesan sesi.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="jw-btn-secondary jw-btn-sm"
                    onClick={() => navigate('/profil-praktik')}
                  >
                    Atur jadwal
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Bottom Row: Events & Komunitas + Krisis Card */}
          <div className="jw-two-col">
            <section className="jw-card">
              <h2 className="jw-section-title" style={{ marginBottom: 12 }}>Komunitas &amp; Events</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                <button
                  type="button"
                  onClick={() => navigate('/komunitas')}
                  style={{
                    background: 'var(--bg-page)',
                    borderRadius: 14,
                    padding: 14,
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5, color: 'var(--text-main)' }}>
                    <Users size={17} color="#4F7259" />
                    <span>Komunitas Jiwara</span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    Ikuti diskusi dan berikan dukungan di ruang komunitas.
                  </p>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>Buka komunitas →</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/events')}
                  style={{
                    background: 'var(--bg-page)',
                    borderRadius: 14,
                    padding: 14,
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5, color: 'var(--text-main)' }}>
                    <BookOpen size={17} color="#4F7259" />
                    <span>Events &amp; Webinar</span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    Lihat agenda kegiatan atau ajukan proposal event edukasi.
                  </p>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>Lihat events →</span>
                </button>
              </div>
            </section>

            <aside className="jw-card-clay" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <h2 className="jw-section-title">Rujukan krisis darurat</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                  Arahkan klien dalam situasi darurat ke layanan krisis 119 yang aktif 24 jam.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a href="tel:119" className="jw-btn-crisis" style={{ minHeight: 48, flex: 1 }}>
                  <PhoneCall size={16} />
                  <span>Hubungi 119</span>
                </a>
                <button
                  type="button"
                  className="jw-btn-secondary"
                  style={{ minHeight: 48, borderColor: 'transparent' }}
                  onClick={() => navigate('/krisis')}
                >
                  Panduan
                </button>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage({ user }) {
  if (user?.role === 'doctor') {
    return <PsychologistDashboard user={user} />;
  }
  return <UserDashboard user={user} />;
}

function UserDashboard({ user }) {
  const navigate = useNavigate();
  const [todayKey] = useState(() => wibDateKey());
  const [logs, setLogs] = useState({});
  const [loadingMood, setLoadingMood] = useState(true);
  const [upcoming, setUpcoming] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [psychologists, setPsychologists] = useState([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [preselectedMood, setPreselectedMood] = useState('Tenang');

  useEffect(() => {
    let cancelled = false;
    getMoodLogs(addDaysKey(todayKey, -(HISTORY_DAYS - 1)), todayKey)
      .then((rows) => {
        if (!cancelled) setLogs(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingMood(false);
      });

    listMyAppointments()
      .then((rows) => {
        if (cancelled) return;
        const now = Date.now();
        const next = rows
          .filter((a) => ['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.tanggal_selesai).getTime() > now)
          .sort((a, b) => new Date(a.tanggal_mulai) - new Date(b.tanggal_mulai))[0];
        setUpcoming(next || null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingSession(false);
      });

    listPublishedPsychologists()
      .then((rows) => {
        if (!cancelled) setPsychologists(rows.slice(0, 3));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [todayKey]);

  const handleSaveMood = async (data) => {
    const log = await saveTodayMood(data);
    setLogs((prev) => ({ ...prev, [log.dateKey]: log }));
    // Sheet dibiarkan terbuka supaya feedback check-in langsung terbaca;
    // user menutupnya lewat tombol tutup atau backdrop.
    return log;
  };

  const openMoodSheet = (moodId = 'Tenang') => {
    setPreselectedMood(moodId);
    setSheetOpen(true);
  };

  const summary = summarize(logs, todayKey);
  const todayLog = logs[todayKey] || null;
  const firstName = user?.name ? user.name.split(' ')[0] : 'Teman';
  const greeting = getTimeGreeting();

  const series = summary.weekly.series;
  const maxScore = Math.max(100, ...series.map((d) => d.score ?? 0));
  const peakDayKey = series.reduce(
    (best, cur) => ((cur.score ?? -1) > (best?.score ?? -1) ? cur : best),
    null
  )?.dateKey;

  const upcomingDate = upcoming ? new Date(upcoming.tanggal_mulai) : null;
  const aptDay = upcomingDate ? upcomingDate.toLocaleDateString('id-ID', { day: '2-digit' }) : '';
  const aptMon = upcomingDate ? upcomingDate.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase() : '';
  const asClient = upcoming && upcoming.id_user === user?.id;
  const counterpartName = upcoming
    ? asClient
      ? upcoming.psikolog?.nama_profesional || 'Psikolog'
      : upcoming.klien?.nama_lengkap || 'Klien'
    : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Bagaimana perasaanmu?"
        subtitle={`${greeting}, ${firstName}`}
        showNotificationBtn
      />

      <main className="jw-content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Hero Check-In Card */}
          <section className="jw-hero-card">
            <div className="jw-hero-top">
              <span className="jw-hero-kicker">CHECK-IN HARI INI</span>
              <span className="jw-streak-pill">
                <Flame size={13} />
                <span>{summary.streak} hari beruntun</span>
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 20,
                flexWrap: 'wrap',
                position: 'relative',
                zIndex: 1,
              }}
            >
              <div style={{ flex: '1 1 320px' }}>
                <h2 className="jw-hero-heading">
                  {todayLog
                    ? `Hari ini terasa ${moodMeta(todayLog.mood).shortLabel.toLowerCase()}.`
                    : 'Ruang untuk segala rasa.'}
                </h2>
                <p style={{ fontSize: 13.5, color: 'var(--primary-border)', marginTop: 6 }}>
                  {todayLog
                    ? `Check-in mood (${todayLog.mood}) sudah tersimpan. Kamu juga dapat menulis refleksi harian.`
                    : 'Luangkan dua menit untuk mengenali perasaanmu hari ini.'}
                </p>

                <div className="jw-mood-row" style={{ maxWidth: 360 }}>
                  {HERO_MOODS.map((m) => {
                    const Icon = m.icon;
                    const isSelected = todayLog?.mood === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className="jw-mood-circle-btn"
                        onClick={() => (todayLog ? navigate('/mood') : openMoodSheet(m.id))}
                        aria-label={`Pilih mood ${m.label}`}
                      >
                        <span
                          className={`jw-mood-circle ${isSelected ? 'selected' : ''}`}
                          style={{ background: m.bg }}
                        >
                          <Icon size={19} />
                        </span>
                        <span className="jw-mood-circle-label" style={{ color: '#FFFFFF' }}>
                          {m.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className="jw-btn-secondary"
                style={{
                  background: '#FAF6EF',
                  borderColor: 'transparent',
                  minWidth: 164,
                }}
                onClick={() => (todayLog ? navigate('/mood') : openMoodSheet('Tenang'))}
              >
                <span>{todayLog ? 'Lihat mood & refleksi' : 'Mulai check-in'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>

          {/* Akses Cepat */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 className="jw-section-title">Akses cepat</h2>
            </div>
            <div className="jw-quick-grid">
              <button type="button" className="jw-quick-tile" onClick={() => navigate('/mood')}>
                <Smile size={21} color="#4F7259" />
                <span>Mood</span>
              </button>
              <button type="button" className="jw-quick-tile" onClick={() => navigate('/psikolog')}>
                <Stethoscope size={21} color="#4F7259" />
                <span>Psikolog</span>
              </button>
              <button type="button" className="jw-quick-tile" onClick={() => navigate('/events')}>
                <BookOpen size={21} color="#4F7259" />
                <span>Events</span>
              </button>
              <button type="button" className="jw-quick-tile crisis" onClick={() => navigate('/krisis')}>
                <PhoneCall size={21} color="#C4704F" />
                <span>Krisis</span>
              </button>
            </div>
          </section>

          {/* Middle Two-Column Row: Weekly Summary + Upcoming Schedule */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 16,
            }}
          >
            {/* Ringkasan Minggu Ini */}
            <section className="jw-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 className="jw-section-title">Ringkasan minggu ini</h2>
                <button
                  type="button"
                  onClick={() => navigate('/mood')}
                  style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}
                >
                  Lihat semua
                </button>
              </div>

              {loadingMood ? (
                <div className="jw-skeleton" style={{ height: 110 }} />
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
                  <div>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Rata-rata mood</span>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
                      <span className="jw-display" style={{ fontSize: 38, color: 'var(--primary)' }}>
                        {summary.weekly.average ?? '—'}
                      </span>
                      {summary.weekly.average !== null && (
                        <span style={{ fontSize: 13, color: 'var(--text-light)' }}>/100</span>
                      )}
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--primary)', marginTop: 6 }}>
                      {summary.weekly.filledDays === 0
                        ? 'Belum ada check-in minggu ini'
                        : summary.weekly.delta !== null
                          ? summary.weekly.delta >= 0
                            ? `Naik ${summary.weekly.delta} poin dari minggu lalu`
                            : `Turun ${Math.abs(summary.weekly.delta)} poin dari minggu lalu`
                          : `${summary.weekly.filledDays} hari tercatat minggu ini`}
                    </p>
                  </div>

                  <div className="jw-bars-7" style={{ width: '50%', maxWidth: 210 }}>
                    {series.map((d) => {
                      const pct = d.score !== null ? Math.max(18, Math.round((d.score / maxScore) * 100)) : 14;
                      const dayIdx = new Date(`${d.dateKey}T00:00:00Z`).getUTCDay();
                      return (
                        <div key={d.dateKey} className="jw-bar-col" title={d.mood ? `${d.mood} (${d.score})` : 'Belum diisi'}>
                          <div
                            className={`jw-bar-pill ${d.dateKey === peakDayKey ? 'peak' : ''}`}
                            style={{
                              height: `${pct}%`,
                              opacity: d.score === null ? 0.45 : 1,
                            }}
                          />
                          <span className="jw-bar-day">{DAY_LETTERS[dayIdx]}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Jadwal Terdekat */}
            <section className="jw-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 className="jw-section-title">Jadwal terdekat</h2>
                <button
                  type="button"
                  onClick={() => navigate('/janji-temu')}
                  style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}
                >
                  Lihat
                </button>
              </div>

              {loadingSession ? (
                <div className="jw-skeleton" style={{ height: 100 }} />
              ) : upcoming ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div className="jw-date-box">
                    <span className="jw-date-box-day">{aptDay}</span>
                    <span className="jw-date-box-mon">{aptMon}</span>
                  </div>

                  <div style={{ flex: 1, minWidth: 150 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                      {counterpartName}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      {formatAppointmentRange(upcoming.tanggal_mulai, upcoming.tanggal_selesai)}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 2 }}>
                      {upcoming.type === 'ONLINE' ? 'Video / Online' : 'Tatap muka'} ·{' '}
                      {upcoming.status === 'CONFIRMED' ? 'Terkonfirmasi' : 'Menunggu'}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="jw-btn-primary jw-btn-sm"
                    onClick={() => navigate('/janji-temu')}
                  >
                    {upcoming.status === 'CONFIRMED' ? 'Detail' : 'Lihat'}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: 'var(--primary-light)',
                        color: 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Calendar size={20} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>Belum ada sesi terjadwal</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Temukan psikolog terverifikasi sesuai kebutuhanmu.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="jw-btn-secondary jw-btn-sm"
                    onClick={() => navigate('/psikolog')}
                  >
                    Cari psikolog
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Bottom Row: Psikolog Pilihan + Krisis Card */}
          <div className="jw-two-col">
            <section className="jw-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 className="jw-section-title">Psikolog pilihan</h2>
                <button
                  type="button"
                  onClick={() => navigate('/psikolog')}
                  style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}
                >
                  Semua psikolog
                </button>
              </div>

              {psychologists.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Jelajahi direktori psikolog terverifikasi untuk memulai sesi konseling.
                </p>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: 12,
                  }}
                >
                  {psychologists.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(`/psikolog/${p.id}`)}
                      style={{
                        background: 'var(--bg-page)',
                        borderRadius: 16,
                        padding: 14,
                        textAlign: 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        border: '1px solid transparent',
                        transition: 'border-color 160ms ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {p.avatar ? (
                          <img src={p.avatar} alt={p.name} className="jw-avatar" style={{ width: 40, height: 40 }} />
                        ) : (
                          <span
                            className={`jw-avatar ${idx % 2 === 1 ? 'warm' : ''}`}
                            style={{ width: 40, height: 40, fontSize: 15 }}
                          >
                            {initialOf(p.name)}
                          </span>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: 'var(--text-main)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {p.name}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {p.tags?.[0] || 'Psikolog Klinis'}
                          </div>
                        </div>
                      </div>

                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                        Lihat profil →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Krisis Card */}
            <aside className="jw-card-clay" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <h2 className="jw-section-title">Butuh bantuan sekarang?</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                  Layanan krisis 119 siap 24 jam, gratis dan rahasia. Kamu tidak sendirian.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a href="tel:119" className="jw-btn-crisis" style={{ minHeight: 48, flex: 1 }}>
                  <PhoneCall size={16} />
                  <span>Hubungi 119</span>
                </a>
                <button
                  type="button"
                  className="jw-btn-secondary"
                  style={{ minHeight: 48, borderColor: 'transparent' }}
                  onClick={() => navigate('/krisis')}
                >
                  Panduan
                </button>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Mood Check-in Bottom Sheet / Desktop Modal */}
      <BottomSheetModal
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Bagaimana perasaanmu?"
        subtitle="Pilih yang paling mendekati. Tidak ada jawaban salah."
        maxWidth={720}
      >
        <MoodCheckInCard
          todayLog={todayLog}
          loading={loadingMood}
          onSave={handleSaveMood}
          initialMood={preselectedMood}
          compact
        />
      </BottomSheetModal>
    </div>
  );
}
