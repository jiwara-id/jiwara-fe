import { Link, useNavigate } from 'react-router-dom';
import { Smile, Stethoscope, Users, ArrowRight } from 'lucide-react';
import JiwaraLogo from '../components/common/JiwaraLogo';

const STEPS = [
  {
    num: '01',
    icon: Smile,
    title: 'Kenali dirimu',
    desc: 'Check-in mood dan refleksi harian yang lembut. Tidak ada penilaian, hanya ruang untuk jujur.',
  },
  {
    num: '02',
    icon: Stethoscope,
    title: 'Temukan pendamping',
    desc: 'Psikolog terverifikasi, online maupun tatap muka, sesuai kenyamananmu.',
  },
  {
    num: '03',
    icon: Users,
    title: 'Tumbuh bersama',
    desc: 'Komunitas anonim dan event yang menguatkan, tanpa tekanan untuk cepat sembuh.',
  },
];

export default function OnboardingPage() {
  const navigate = useNavigate();

  return (
    <div className="jw-auth-split">
      {/* Left: Brand & Lotus Illustration */}
      <section className="jw-auth-brand-panel cream" style={{ padding: '44px 64px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <JiwaraLogo size={36} variant="badge" />
            <span className="jw-display" style={{ fontSize: 24 }}>Jiwara</span>
          </Link>
        </div>

        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px 0' }}>
          <div
            style={{
              width: 340,
              height: 340,
              borderRadius: '9999px',
              background: 'var(--primary-light)',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: -12,
                bottom: 24,
                width: 140,
                height: 140,
                borderRadius: '9999px',
                background: 'var(--accent-soft)',
              }}
            />
            <JiwaraLogo size={220} variant="lotus" style={{ position: 'relative', zIndex: 1 }} />
          </div>
        </div>

        <div>
          <h1 className="jw-display" style={{ fontSize: 38, lineHeight: 1.15 }}>
            Ruang untuk segala rasa.
          </h1>
          <p style={{ fontSize: 15, color: 'var(--text-muted)', marginTop: 12, maxWidth: 480 }}>
            Kenali dirimu, temukan pendamping, dan tumbuh bersama komunitas yang peduli.
          </p>
        </div>
      </section>

      {/* Right (Desktop) / Full Screen (Mobile) */}
      <section
        className="jw-auth-form-panel"
        style={{
          background: undefined,
          padding: 0,
        }}
      >
        {/* Mobile Layout */}
        <div className="jw-ob-mobile">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <JiwaraLogo size={32} variant="badge" />
              <span className="jw-display" style={{ fontSize: 18 }}>Jiwara</span>
            </Link>
            <Link
              to="/login"
              style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', padding: '8px 4px' }}
            >
              Lewati
            </Link>
          </div>

          <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', margin: '18px 0 12px' }}>
            <div
              style={{
                width: 240,
                height: 240,
                borderRadius: '9999px',
                background: 'var(--primary-light)',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  right: -6,
                  bottom: 18,
                  width: 96,
                  height: 96,
                  borderRadius: '9999px',
                  background: 'var(--accent-soft)',
                }}
              />
              <JiwaraLogo size={156} variant="lotus" style={{ position: 'relative', zIndex: 1 }} />
            </div>
          </div>

          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <h1 className="jw-display" style={{ fontSize: 36 }}>Jiwara</h1>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>
              Ruang untuk segala rasa.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 26 }}>
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.num} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      minWidth: 36,
                      borderRadius: '9999px',
                      background: 'var(--primary-light)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={17} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>{step.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45 }}>{step.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              type="button"
              className="jw-btn-primary"
              style={{ width: '100%', minHeight: 50, borderRadius: 16 }}
              onClick={() => navigate('/register')}
            >
              <span>Mulai perjalanan</span>
              <ArrowRight size={17} />
            </button>
            <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              Sudah punya akun?{' '}
              <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                Masuk
              </Link>
            </div>
            <div style={{ textAlign: 'center' }}>
              <Link to="/krisis" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>
                Butuh bantuan segera? Hubungi 119
              </Link>
            </div>
          </div>
        </div>

        {/* Desktop Right Sage Panel */}
        <div className="jw-ob-desktop">
          <div className="jw-ob-circle-1" />
          <div className="jw-ob-circle-2" />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: 'var(--primary-border)',
                textTransform: 'uppercase',
              }}
            >
              MULAI PERJALANANMU
            </span>
            <h2
              className="jw-display"
              style={{ fontSize: 34, color: '#FAF6EF', marginTop: 12, lineHeight: 1.2 }}
            >
              Tiga langkah kecil,<br />satu ruang yang tenang.
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 28, marginTop: 44 }}>
              {STEPS.map((step) => (
                <div key={step.num} style={{ display: 'flex', alignItems: 'flex-start', gap: 18 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--primary-border)', paddingTop: 2 }}>
                    {step.num}
                  </span>
                  <div>
                    <h3 className="jw-display" style={{ fontSize: 18, color: '#FAF6EF' }}>
                      {step.title}
                    </h3>
                    <p style={{ fontSize: 13.5, color: 'var(--primary-border)', marginTop: 4, lineHeight: 1.55, maxWidth: 440 }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position: 'relative', zIndex: 1, marginTop: 40, maxWidth: 420 }}>
            <button
              type="button"
              className="jw-btn-secondary"
              style={{ width: '100%', minHeight: 52, background: '#FFFFFF', borderColor: 'var(--primary-border)' }}
              onClick={() => navigate('/register')}
            >
              <span>Mulai perjalanan</span>
              <ArrowRight size={17} />
            </button>
            <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--primary-border)', marginTop: 16 }}>
              Sudah punya akun?{' '}
              <Link to="/login" style={{ color: '#FFFFFF', fontWeight: 700, textDecoration: 'underline' }}>
                Masuk
              </Link>
            </div>
            <p style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--primary-border)', marginTop: 14, opacity: 0.9 }}>
              Tenang, privasimu kami jaga. ·{' '}
              <Link to="/krisis" style={{ color: '#FAF6EF', fontWeight: 700 }}>
                Layanan krisis 119
              </Link>
            </p>
          </div>
        </div>
      </section>

      <style>{`
        .jw-ob-mobile {
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          padding: 20px 24px calc(24px + env(safe-area-inset-bottom, 0px));
          background: var(--bg-page);
        }
        .jw-ob-desktop {
          display: none;
        }
        @media (min-width: 1024px) {
          .jw-ob-mobile { display: none; }
          .jw-ob-desktop {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            min-height: 100vh;
            padding: 64px;
            background: var(--primary);
            position: relative;
            overflow: hidden;
          }
          .jw-ob-circle-1 {
            position: absolute;
            top: -80px;
            right: -60px;
            width: 300px;
            height: 300px;
            border-radius: 9999px;
            background: var(--primary-mid);
            opacity: 0.45;
          }
          .jw-ob-circle-2 {
            position: absolute;
            bottom: -90px;
            left: -70px;
            width: 280px;
            height: 280px;
            border-radius: 9999px;
            background: var(--primary-hover);
            opacity: 0.55;
          }
        }
      `}</style>
    </div>
  );
}
