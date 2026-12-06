import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Smile, Stethoscope, Users } from 'lucide-react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import JiwaraLogo from '../components/common/JiwaraLogo';

const REGISTER_BENEFITS = [
  {
    icon: Smile,
    title: 'Check-in mood yang lembut',
    desc: 'Kenali pola dan pemicu tanpa menghakimi diri.',
  },
  {
    icon: Stethoscope,
    title: 'Psikolog terverifikasi',
    desc: 'Online atau tatap muka, sesuai kenyamananmu.',
  },
  {
    icon: Users,
    title: 'Komunitas anonim',
    desc: 'Ruang cerita yang saling menguatkan.',
  },
];

export default function AuthPage({ initialMode = 'login', onAuthSuccess }) {
  const navigate = useNavigate();
  const location = useLocation();

  const mode = location.pathname === '/register'
    ? 'register'
    : location.pathname === '/login'
    ? 'login'
    : initialMode;

  const handleSwitchMode = (newMode) => {
    navigate(newMode === 'register' ? '/register' : '/login');
  };

  const notice = location.state?.notice || '';

  const handleAuthSuccess = (user) => {
    if (onAuthSuccess) {
      onAuthSuccess(user);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="jw-auth-split">
      {/* Left Desktop Panel */}
      {mode === 'login' ? (
        <aside className="jw-auth-brand-panel sage">
          <div
            style={{
              position: 'absolute',
              left: -120,
              bottom: -80,
              width: 420,
              height: 420,
              borderRadius: '9999px',
              background: 'var(--primary-mid)',
              opacity: 0.4,
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: -40,
              top: 80,
              width: 260,
              height: 260,
              borderRadius: '9999px',
              background: 'var(--primary-hover)',
              opacity: 0.55,
            }}
          />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
              <JiwaraLogo size={50} variant="inverse" />
              <span className="jw-display" style={{ fontSize: 26, color: '#FAF6EF' }}>Jiwara</span>
            </Link>

            <h2
              className="jw-display"
              style={{ fontSize: 52, color: '#FAF6EF', lineHeight: 1.12, marginTop: 64 }}
            >
              Ruang untuk<br />segala rasa.
            </h2>
            <p
              style={{
                fontSize: 14.5,
                color: 'var(--primary-border)',
                lineHeight: 1.65,
                marginTop: 20,
                maxWidth: 440,
              }}
            >
              Konseling psikologi, pelacakan suasana hati, dan ruang cerita anonim — semua dalam satu tempat yang tenang.
            </p>
          </div>

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div
              style={{
                background: 'rgba(110, 139, 116, 0.55)',
                borderRadius: 20,
                padding: '22px 24px',
                maxWidth: 480,
              }}
            >
              <p className="jw-display" style={{ fontSize: 16, fontWeight: 600, color: '#FAF6EF', lineHeight: 1.55 }}>
                “Aku belajar bahwa meminta bantuan bukan tanda lemah, tapi cara lain untuk bertahan.”
              </p>
              <p style={{ fontSize: 12, color: 'var(--primary-border)', marginTop: 14 }}>
                — Ayu, anggota Jiwara
              </p>
            </div>

            <p style={{ fontSize: 11.5, color: 'var(--primary-border)', marginTop: 28 }}>
              © {new Date().getFullYear()} Jiwara · Ruang aman, bukan pengganti layanan darurat.
            </p>
          </div>
        </aside>
      ) : (
        <aside className="jw-auth-brand-panel clay">
          <div
            style={{
              position: 'absolute',
              left: -100,
              bottom: -60,
              width: 360,
              height: 360,
              borderRadius: '9999px',
              background: 'var(--accent)',
              opacity: 0.14,
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: -40,
              top: 90,
              width: 240,
              height: 240,
              borderRadius: '9999px',
              background: 'var(--primary-light)',
              opacity: 0.9,
            }}
          />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
              <JiwaraLogo size={44} variant="badge" />
              <span className="jw-display" style={{ fontSize: 24, color: 'var(--text-main)' }}>Jiwara</span>
            </Link>

            <h2
              className="jw-display"
              style={{ fontSize: 50, color: 'var(--text-main)', lineHeight: 1.12, marginTop: 64 }}
            >
              Mulai dari<br />satu napas.
            </h2>
            <p
              style={{
                fontSize: 14.5,
                color: 'var(--text-muted)',
                lineHeight: 1.6,
                marginTop: 18,
                maxWidth: 460,
              }}
            >
              Tidak perlu langsung sembuh. Cukup mulai mengenali diri, satu hari satu cerita.
            </p>
          </div>

          <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: 22 }}>
            {REGISTER_BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '9999px',
                      background: '#FFFFFF',
                      color: 'var(--accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={19} />
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>{b.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{b.desc}</div>
                  </div>
                </div>
              );
            })}

            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 18 }}>
              Privasi terjaga. Data terenkripsi.
            </p>
          </div>
        </aside>
      )}

      {/* Right Form Panel */}
      <main className="jw-auth-form-panel">
        <div className="jw-auth-inner">
          {/* Top Navigation Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 24,
            }}
          >
            <button
              type="button"
              onClick={() => navigate('/onboarding')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--text-muted)',
                minHeight: 40,
              }}
            >
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '9999px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ArrowLeft size={16} />
              </span>
              <span>Kembali</span>
            </button>

            <Link
              to="/admin"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 700,
                color: 'var(--text-muted)',
                padding: '6px 12px',
                borderRadius: 9999,
                border: '1px solid var(--border-color)',
                background: 'var(--bg-card)',
              }}
            >
              <ShieldCheck size={14} color="#4F7259" />
              <span>Panel Admin</span>
            </Link>
          </div>

          {mode === 'login' ? (
            <LoginForm
              notice={notice}
              onSwitchToRegister={() => handleSwitchMode('register')}
              onSuccess={handleAuthSuccess}
            />
          ) : (
            <RegisterForm
              onSwitchToLogin={() => handleSwitchMode('login')}
              onSuccess={handleAuthSuccess}
              onNeedsConfirmation={(email) => {
                navigate('/login', {
                  state: {
                    notice: `Pendaftaran berhasil! Kami telah mengirim link konfirmasi ke ${email}. Konfirmasi email kamu, lalu masuk di sini.`,
                  },
                });
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
