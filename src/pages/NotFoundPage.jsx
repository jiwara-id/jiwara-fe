import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import JiwaraLogo from '../components/common/JiwaraLogo';

export default function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg-page)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div className="jw-card" style={{ maxWidth: 440, width: '100%', padding: '36px 28px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', marginBottom: 18 }}>
          <JiwaraLogo size={52} variant="badge" />
        </div>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '9999px',
            background: 'var(--accent-soft)',
            color: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px',
          }}
        >
          <Compass size={26} />
        </div>
        <h1 className="jw-display" style={{ fontSize: 40 }}>404</h1>
        <h2 className="jw-display" style={{ fontSize: 20, marginTop: 6 }}>Halaman tidak ditemukan</h2>
        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8, marginBottom: 24, lineHeight: 1.6 }}>
          Sepertinya halaman yang kamu tuju tidak tersedia atau telah dipindahkan.
        </p>
        <Link to="/dashboard" className="jw-btn-primary" style={{ width: '100%' }}>
          <ArrowLeft size={16} />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    </div>
  );
}
