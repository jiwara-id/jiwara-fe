import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { handleOAuthCallback } from '../service/authService';
import { Loader2, AlertCircle, ArrowLeft, CheckCircle2, Shield } from 'lucide-react';
import JiwaraLogo from '../components/common/JiwaraLogo';

export default function AuthCallbackPage({ onAuthSuccess }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');

  // Props bisa berganti identitas setiap App re-render. Simpan versi terbaru
  // di ref supaya proses OAuth tidak ikut dijalankan ulang.
  const navigateRef = useRef(navigate);
  const onAuthSuccessRef = useRef(onAuthSuccess);
  const startedRef = useRef(false);
  const unmountedRef = useRef(false);

  useEffect(() => {
    navigateRef.current = navigate;
    onAuthSuccessRef.current = onAuthSuccess;
  });

  useEffect(() => {
    // Satu kunjungan callback hanya boleh menukar kode sekali. Tanpa guard ini,
    // App re-render membuat effect jalan lagi, marker niat role sudah terhapus,
    // dan tujuan onboarding tertimpa /dashboard.
    unmountedRef.current = false;
    if (startedRef.current) return;
    startedRef.current = true;

    const processOAuth = async () => {
      try {
        const userData = await handleOAuthCallback();
        setStatus('success');
        setTimeout(() => {
          if (unmountedRef.current) return;
          if (onAuthSuccessRef.current) {
            onAuthSuccessRef.current(userData);
          } else {
            navigateRef.current(userData?.redirectTo || '/dashboard', { replace: true });
          }
        }, 800);
      } catch (err) {
        if (unmountedRef.current) return;
        setStatus('error');
        setErrorMessage(
          err.message || 'Gagal memproses autentikasi Google. Silakan coba masuk kembali.'
        );
      }
    };

    processOAuth();
  }, []);

  useEffect(() => () => {
    unmountedRef.current = true;
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column', padding: 20 }}>
      <header style={{ maxWidth: 1040, width: '100%', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/login" className="jw-btn-ghost" style={{ borderRadius: 9999 }}>
          <ArrowLeft size={16} />
          <span>Kembali ke Masuk</span>
        </Link>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <JiwaraLogo size={34} variant="badge" />
          <span className="jw-display" style={{ fontSize: 20 }}>Jiwara</span>
        </Link>
      </header>

      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 0' }}>
        <div className="jw-card" style={{ maxWidth: 440, width: '100%', padding: '36px 28px', textAlign: 'center' }}>
          {status === 'loading' && (
            <>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '9999px',
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 18px',
                }}
              >
                <Loader2 className="animate-spin" size={28} />
              </div>
              <h1 className="jw-display" style={{ fontSize: 22 }}>Menghubungkan akun Google…</h1>
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.55 }}>
                Tunggu sejenak, kami sedang menyiapkan ruang aman Jiwara untukmu.
              </p>
              <div style={{ marginTop: 20, display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-light)' }}>
                <Shield size={14} color="#4F7259" />
                <span>Koneksi terenkripsi aman</span>
              </div>
            </>
          )}

          {status === 'success' && (
            <>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '9999px',
                  background: 'var(--green-soft)',
                  color: 'var(--green)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 18px',
                }}
              >
                <CheckCircle2 size={30} />
              </div>
              <h1 className="jw-display" style={{ fontSize: 22 }}>Berhasil masuk!</h1>
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8 }}>
                Mengalihkan kamu ke Beranda Jiwara…
              </p>
            </>
          )}

          {status === 'error' && (
            <>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '9999px',
                  background: 'var(--red-soft)',
                  color: 'var(--red)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 18px',
                }}
              >
                <AlertCircle size={30} />
              </div>
              <h1 className="jw-display" style={{ fontSize: 22 }}>Gagal menghubungkan Google</h1>
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8, marginBottom: 20 }}>
                {errorMessage}
              </p>
              <Link to="/login" className="jw-btn-primary">
                Kembali ke halaman masuk
              </Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
