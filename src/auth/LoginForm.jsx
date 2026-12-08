import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, UserCheck, Stethoscope, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { loginService, loginWithGoogle } from '../service/authService';
import GoogleConfigModal from './GoogleConfigModal';
import JiwaraLogo from '../components/common/JiwaraLogo';
import { useToast } from '../context/ToastContext';

export default function LoginForm({ onSwitchToRegister, onSuccess, notice, initialRole = 'user' }) {
  const { showToast } = useToast();
  const [role, setRole] = useState(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Mohon isi email dan kata sandi kamu.');
      return;
    }

    setIsLoading(true);
    try {
      const userData = await loginService({ email, password, role, rememberMe });
      setIsLoading(false);
      onSuccess?.(userData);
    } catch (err) {
      setIsLoading(false);
      setError(err.message || 'Gagal masuk. Silakan coba lagi.');
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle({ role });
    } catch (err) {
      setIsGoogleLoading(false);
      if (err.code === 'PROVIDER_DISABLED') {
        setShowConfigModal(true);
      } else {
        setError(err.message || 'Gagal memulai masuk dengan Google.');
      }
    }
  };

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 22 }}>
        <div style={{ display: 'inline-flex', marginBottom: 14 }}>
          <JiwaraLogo size={56} variant="badge" />
        </div>
        <h1 className="jw-display" style={{ fontSize: 28 }}>Selamat datang kembali</h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 6 }}>
          Lanjutkan ruang amanmu. Kami menjaga privasimu.
        </p>
      </div>

      <div className="jw-card" style={{ padding: 22 }}>
        {/* Role Switcher */}
        <div className="jw-tabs" style={{ marginBottom: 18 }}>
          <button
            type="button"
            className={`jw-tab-btn ${role === 'user' ? 'active' : ''}`}
            onClick={() => setRole('user')}
          >
            <UserCheck size={15} />
            <span>Pengguna</span>
          </button>
          <button
            type="button"
            className={`jw-tab-btn ${role === 'doctor' ? 'active' : ''}`}
            onClick={() => setRole('doctor')}
          >
            <Stethoscope size={15} />
            <span>Mitra Psikolog</span>
          </button>
        </div>

        {notice && !error && (
          <div className="jw-alert success" style={{ marginBottom: 16 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={16} />
              <span>{notice}</span>
            </span>
          </div>
        )}

        {error && (
          <div className="jw-alert error" style={{ marginBottom: 16 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="login-email" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Email
            </label>
            <div className="jw-input-wrap">
              <Mail className="jw-input-icon" size={17} />
              <input
                id="login-email"
                type="email"
                className="jw-input with-icon"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label htmlFor="login-password" style={{ fontSize: 12.5, fontWeight: 700 }}>
                Kata sandi
              </label>
              <button
                type="button"
                onClick={() => showToast('Link pemulihan kata sandi dikirim jika email terdaftar.', 'info')}
                style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}
              >
                Lupa kata sandi?
              </button>
            </div>
            <div className="jw-input-wrap">
              <Lock className="jw-input-icon" size={17} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="jw-input with-icon with-right"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Tampilkan atau sembunyikan kata sandi"
                style={{
                  position: 'absolute',
                  right: 8,
                  width: 34,
                  height: 34,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-light)',
                }}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: '#4F7259' }}
            />
            <span>Ingat saya</span>
          </label>

          <button type="submit" className="jw-btn-primary" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                <span>Memproses…</span>
              </>
            ) : (
              <>
                <span>Masuk</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0' }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
          <span style={{ fontSize: 12, color: 'var(--text-light)' }}>atau</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
        </div>

        <button
          type="button"
          className="jw-btn-secondary"
          style={{ width: '100%', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
          onClick={handleGoogleLogin}
          disabled={isGoogleLoading || isLoading}
        >
          {isGoogleLoading ? (
            <Loader2 size={17} className="animate-spin" color="#4F7259" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
          )}
          <span>{isGoogleLoading ? 'Menghubungkan ke Google…' : 'Masuk dengan Google'}</span>
        </button>
      </div>

      <p style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--text-muted)', marginTop: 20 }}>
        Belum punya akun?{' '}
        <button type="button" onClick={onSwitchToRegister} style={{ color: 'var(--primary)', fontWeight: 700 }}>
          Daftar gratis
        </button>
      </p>

      <p style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--text-light)', marginTop: 12, lineHeight: 1.5 }}>
        Dengan masuk, kamu menyetujui Kebijakan Privasi dan Ketentuan Layanan Jiwara.
      </p>

      <p style={{ textAlign: 'center', marginTop: 16 }}>
        <Link to="/krisis" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent)' }}>
          Butuh bantuan? Hubungi 119
        </Link>
      </p>

      <GoogleConfigModal isOpen={showConfigModal} onClose={() => setShowConfigModal(false)} />
    </div>
  );
}
