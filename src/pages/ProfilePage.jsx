import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Settings,
  ShieldCheck,
  AlertCircle,
  Info,
  ChevronRight,
  LogOut,
  Edit3,
  Stethoscope,
  CalendarPlus,
} from 'lucide-react';
import DashboardHeader from '../components/dashboard/navigation/DashboardHeader';
import BottomSheetModal from '../components/common/BottomSheetModal';
import JiwaraLogo from '../components/common/JiwaraLogo';
import { addDaysKey, getMoodLogs, summarize, wibDateKey } from '../service/moodService';
import { listMyAppointments } from '../service/appointmentService';

const initialOf = (name = '') => (name.trim()[0] || 'A').toUpperCase();

export default function ProfilePage({ user, onLogout }) {
  const navigate = useNavigate();
  const [streak, setStreak] = useState(0);
  const [moodCount, setMoodCount] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const today = wibDateKey();
    getMoodLogs(addDaysKey(today, -59), today)
      .then((logs) => {
        if (cancelled) return;
        setMoodCount(Object.keys(logs).length);
        setStreak(summarize(logs, today).streak);
      })
      .catch(() => {});

    listMyAppointments()
      .then((rows) => {
        if (!cancelled) setSessionCount(rows.length);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const menuItems = [
    {
      icon: Edit3,
      label: 'Edit profil',
      desc: 'Nama tampilan, foto, dan kota',
      onClick: () => navigate('/pengaturan'),
    },
    {
      icon: Settings,
      label: 'Pengaturan akun',
      desc: 'Notifikasi dan preferensi aplikasi',
      onClick: () => navigate('/pengaturan?tab=notifikasi'),
    },
    {
      icon: ShieldCheck,
      label: 'Privasi & keamanan',
      desc: 'Anonimitas komunitas dan data pribadi',
      onClick: () => navigate('/pengaturan?tab=privasi'),
    },
    {
      icon: Stethoscope,
      label: user?.role === 'doctor' ? 'Profil praktik psikolog' : 'Daftar / status mitra psikolog',
      desc: user?.role === 'doctor' ? 'Kelola jadwal, tarif, dan info praktik' : 'Ajukan verifikasi sebagai psikolog Jiwara',
      onClick: () => navigate('/profil-praktik'),
    },
    {
      icon: CalendarPlus,
      label: 'Pengajuan event saya',
      desc: 'Lihat status proposal atau ajukan workshop baru',
      onClick: () => navigate('/events?tab=proposals'),
    },
    {
      icon: AlertCircle,
      label: 'Bantuan & krisis',
      desc: 'Layanan darurat 24 jam · 119',
      warm: true,
      onClick: () => navigate('/krisis'),
    },
    {
      icon: Info,
      label: 'Tentang Jiwara',
      desc: 'Misi, nilai Bumi Hangat, dan pedoman ruang aman',
      onClick: () => setAboutOpen(true),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <DashboardHeader
        title="Profil"
        subtitle="Kelola identitas, privasi, dan ruang amanmu."
        rightAction={
          <button
            type="button"
            className="jw-icon-btn"
            onClick={() => navigate('/pengaturan')}
            aria-label="Pengaturan"
            title="Pengaturan"
          >
            <Settings size={18} />
          </button>
        }
      />

      <main className="jw-content">
        <div className="jw-profile-grid">
          {/* Left Identity Card */}
          <section className="jw-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ height: 108, background: 'var(--primary)', position: 'relative', overflow: 'hidden' }}>
              <div
                style={{
                  position: 'absolute',
                  right: -20,
                  top: -20,
                  width: 120,
                  height: 120,
                  borderRadius: '9999px',
                  background: 'var(--primary-mid)',
                  opacity: 0.45,
                }}
              />
            </div>

            <div style={{ padding: '0 22px 22px' }}>
              <div style={{ marginTop: -42, position: 'relative', zIndex: 1 }}>
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user?.name || 'Profil'}
                    className="jw-avatar"
                    style={{ width: 84, height: 84, border: '3px solid #FFFFFF' }}
                  />
                ) : (
                  <span
                    className="jw-avatar"
                    style={{
                      width: 84,
                      height: 84,
                      fontSize: 30,
                      background: 'var(--bg-page)',
                      border: '3px solid #FFFFFF',
                    }}
                  >
                    {initialOf(user?.name)}
                  </span>
                )}
              </div>

              <h2 className="jw-display" style={{ fontSize: 22, marginTop: 14 }}>
                {user?.name || 'Pengguna Jiwara'}
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                {user?.email || 'anggota@jiwara.id'}
              </p>

              <div style={{ marginTop: 10 }}>
                <span className="jw-badge sage">
                  {user?.role === 'doctor' ? 'Psikolog Terverifikasi' : 'Anggota Jiwara'}
                </span>
              </div>

              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 14, fontStyle: 'italic' }}>
                “Pelan-pelan saja, yang penting bertumbuh.”
              </p>

              {/* Stats */}
              <div
                style={{
                  marginTop: 18,
                  padding: '14px 0',
                  borderTop: '1px solid var(--border-color)',
                  borderBottom: '1px solid var(--border-color)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>{streak}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Streak</div>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>{sessionCount}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Sesi</div>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>{moodCount}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Catatan mood</div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  className="jw-btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => navigate('/pengaturan')}
                >
                  <User size={16} />
                  <span>Edit profil</span>
                </button>
                <button
                  type="button"
                  className="jw-btn-danger-outline"
                  style={{ width: '100%', color: 'var(--accent)', borderColor: 'var(--border-color)' }}
                  onClick={onLogout}
                >
                  <LogOut size={16} />
                  <span>Keluar dari akun</span>
                </button>
              </div>
            </div>
          </section>

          {/* Right Menu & Privacy Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="jw-card" style={{ padding: '18px 20px' }}>
              <h2 className="jw-section-title" style={{ marginBottom: 12 }}>Akun &amp; preferensi</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '10px 8px',
                        borderRadius: 12,
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 9999,
                            background: item.warm ? 'var(--accent-soft)' : 'var(--primary-light)',
                            color: item.warm ? 'var(--accent)' : 'var(--primary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={16} />
                        </span>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                            {item.label}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-light)' }}>{item.desc}</div>
                        </div>
                      </div>
                      <ChevronRight size={17} color="#8A968E" />
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="jw-card-sage">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>
                <ShieldCheck size={18} />
                <span>Privasimu prioritas kami</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                Data terenkripsi dan catatan mood hanya bisa dibaca olehmu. Identitas di Ruang Cerita selalu disamarkan.
              </p>
              <button
                type="button"
                onClick={() => navigate('/pengaturan?tab=privasi')}
                style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)', marginTop: 12 }}
              >
                Kelola privasi →
              </button>
            </section>
          </div>
        </div>
      </main>

      <BottomSheetModal
        isOpen={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title="Tentang Jiwara"
        subtitle="Ruang untuk segala rasa."
        maxWidth={480}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14, padding: '8px 0' }}>
          <JiwaraLogo size={64} variant="badge" />
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Jiwara hadir sebagai ruang aman yang hangat dan manusiawi untuk mengenali suasana hati, berbagi cerita secara anonim, dan terhubung dengan psikolog terverifikasi.
          </p>
          <button type="button" className="jw-btn-primary" style={{ width: '100%' }} onClick={() => setAboutOpen(false)}>
            Tutup
          </button>
        </div>
      </BottomSheetModal>

      <style>{`
        .jw-profile-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        @media (min-width: 1024px) {
          .jw-profile-grid {
            grid-template-columns: 380px minmax(0, 1fr);
            gap: 20px;
            align-items: start;
          }
        }
      `}</style>
    </div>
  );
}
