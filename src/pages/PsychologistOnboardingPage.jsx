import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import JiwaraLogo from '../components/common/JiwaraLogo';
import ProfilPsikologPage from './ProfilPsikologPage';

export default function PsychologistOnboardingPage({ user, onLogout, onUpdateUser }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border-color)',
          padding: '14px 20px',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <JiwaraLogo size={34} variant="badge" />
            </Link>
            <div>
              <h1 className="jw-display" style={{ fontSize: 19, lineHeight: 1.2 }}>
                Onboarding Mitra Psikolog
              </h1>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Lengkapi data praktik, dokumen HIMPSI/SIPP, dan jadwal sebelum masuk ke dashboard.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="jw-btn-ghost jw-btn-sm"
              onClick={onLogout}
              aria-label="Keluar dari akun"
            >
              <LogOut size={14} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <ProfilPsikologPage user={user} onUpdateUser={onUpdateUser} standalone />
    </div>
  );
}
