import { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowRight, UserCheck, Stethoscope, AlertCircle, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';
import { registerService, loginWithGoogle } from '../service/authService';
import GoogleConfigModal from './GoogleConfigModal';
import JiwaraLogo from '../components/common/JiwaraLogo';

export default function RegisterForm({ onSwitchToLogin, onSuccess, onNeedsConfirmation }) {
  const [role, setRole] = useState('user');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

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
        setError(err.message || 'Gagal memulai pendaftaran dengan Google.');
      }
    }
  };

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { label: '', score: 0, color: 'var(--border-color)' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;
    if (score <= 1) return { label: 'Lemah', score: 33, color: 'var(--red)' };
    if (score === 2) return { label: 'Sedang', score: 66, color: 'var(--accent)' };
    return { label: 'Kuat', score: 100, color: 'var(--primary)' };
  };

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Mohon lengkapi seluruh formulir pendaftaran.');
      return;
    }
    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (!agreedTerms) {
      setError('Kamu perlu menyetujui Ketentuan Layanan dan Kebijakan Privasi.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await registerService({ name, email, phone, password, role });
      setIsLoading(false);
      if (result.needsEmailConfirmation) {
        onNeedsConfirmation?.(result.email, role);
        return;
      }
      onSuccess?.(role === 'doctor' ? { ...result, redirectTo: '/onboarding-psikolog' } : result);
    } catch (err) {
      setIsLoading(false);
      setError(err.message || 'Gagal mendaftar. Silakan coba lagi.');
    }
  };

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ display: 'inline-flex', marginBottom: 12 }}>
          <JiwaraLogo size={52} variant="badge" />
        </div>
        <h1 className="jw-display" style={{ fontSize: 28 }}>Buat ruang amanmu</h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 6 }}>
          Gratis, tanpa tekanan. Kamu bisa berhenti kapan saja.
        </p>
      </div>

      <div className="jw-card" style={{ padding: 24 }}>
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

        {role === 'doctor' && (
          <div className="jw-alert info" style={{ marginBottom: 14, fontSize: 12.5 }}>
            <span>
              Akun baru dimulai sebagai <strong>Pengguna</strong>. Setelah mendaftar, formulir onboarding Mitra Psikolog terbuka otomatis. Lengkapi dokumen HIMPSI/SIPP &amp; jadwal untuk diverifikasi admin.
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

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label htmlFor="reg-name" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Nama panggilan
            </label>
            <div className="jw-input-wrap">
              <User className="jw-input-icon" size={17} />
              <input
                id="reg-name"
                type="text"
                className="jw-input with-icon"
                placeholder="Contoh: Ayu Lestari"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Email
            </label>
            <div className="jw-input-wrap">
              <Mail className="jw-input-icon" size={17} />
              <input
                id="reg-email"
                type="email"
                className="jw-input with-icon"
                placeholder="ayu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-phone" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Nomor WhatsApp (opsional)
            </label>
            <div className="jw-input-wrap">
              <Phone className="jw-input-icon" size={17} />
              <input
                id="reg-phone"
                type="tel"
                className="jw-input with-icon"
                placeholder="081234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Kata sandi
            </label>
            <div className="jw-input-wrap">
              <Lock className="jw-input-icon" size={17} />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                className="jw-input with-icon with-right"
                placeholder="Minimal 8 karakter"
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

            {password && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                <div style={{ flex: 1, height: 5, borderRadius: 9999, background: 'var(--border-color)', overflow: 'hidden' }}>
                  <div style={{ width: `${strength.score}%`, height: '100%', background: strength.color, transition: 'width 180ms ease' }} />
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: strength.color }}>{strength.label}</span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm-password" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
              Konfirmasi kata sandi
            </label>
            <div className="jw-input-wrap">
              <Lock className="jw-input-icon" size={17} />
              <input
                id="reg-confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="jw-input with-icon with-right"
                placeholder="Ulangi kata sandi"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              {confirmPassword && password === confirmPassword && (
                <CheckCircle2
                  size={17}
                  color="#4F7259"
                  style={{ position: 'absolute', right: 12 }}
                />
              )}
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 12.5, color: 'var(--text-muted)', cursor: 'pointer', lineHeight: 1.45 }}>
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              style={{ width: 18, height: 18, marginTop: 2, accentColor: '#4F7259', flexShrink: 0 }}
              required
            />
            <span>Saya menyetujui Ketentuan Layanan dan Kebijakan Privasi Jiwara.</span>
          </label>

          <button type="submit" className="jw-btn-primary" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                <span>Membuat akun…</span>
              </>
            ) : (
              <>
                <span>Buat akun</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0' }}>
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
          <span>{isGoogleLoading ? 'Menghubungkan ke Google…' : 'Daftar dengan Google'}</span>
        </button>
      </div>

      <p style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--text-muted)', marginTop: 18 }}>
        Sudah punya akun?{' '}
        <button type="button" onClick={onSwitchToLogin} style={{ color: 'var(--primary)', fontWeight: 700 }}>
          Masuk
        </button>
      </p>

      <div
        className="jw-card-sage"
        style={{
          marginTop: 18,
          padding: '14px 16px',
          borderRadius: 16,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
        }}
      >
        <ShieldCheck size={20} color="#4F7259" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>Privasimu prioritas kami</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Data terenkripsi. Identitas di komunitas selalu anonim.
          </div>
        </div>
      </div>

      <p style={{ textAlign: 'center', marginTop: 16 }}>
        <Link to="/krisis" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent)' }}>
          Butuh bantuan? Hubungi 119
        </Link>
      </p>

      <GoogleConfigModal isOpen={showConfigModal} onClose={() => setShowConfigModal(false)} />
    </div>
  );
}
