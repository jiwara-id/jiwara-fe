import { useState } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import BottomSheetModal from '../components/common/BottomSheetModal';

export default function GoogleConfigModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  // Project ref diturunkan dari env, bukan ditulis manual, supaya modal tidak
  // pernah menunjuk project Supabase yang berbeda dari yang dipakai aplikasi.
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const projectRef = supabaseUrl.match(/^https:\/\/([a-z0-9]+)\.supabase\.co$/)?.[1] || '';
  const callbackUrl = projectRef ? `${supabaseUrl}/auth/v1/callback` : '';
  const supabaseProjectUrl = projectRef
    ? `https://supabase.com/dashboard/project/${projectRef}/auth/providers`
    : 'https://supabase.com/dashboard/projects';
  const googleConsoleUrl = 'https://console.cloud.google.com/apis/credentials';

  const handleCopy = async () => {
    if (!callbackUrl) {
      setCopyError('VITE_SUPABASE_URL belum diisi, callback URL tidak bisa ditentukan.');
      return;
    }
    try {
      await navigator.clipboard.writeText(callbackUrl);
      setCopied(true);
      setCopyError('');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError('Browser menolak akses clipboard. Salin URL di atas secara manual.');
    }
  };

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={onClose}
      title="Aktivasi Google Login"
      subtitle="Provider Google perlu diaktifkan di dashboard Supabase."
      maxWidth={560}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="jw-card-sm">
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>1. Buat OAuth Client ID di Google Cloud</div>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Buat <strong>OAuth client ID</strong> bertipe <strong>Web application</strong>.
          </p>
          <a
            href={googleConsoleUrl}
            target="_blank"
            rel="noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'var(--primary)', marginTop: 8 }}
          >
            <span>Buka Google Cloud Console</span>
            <ExternalLink size={13} />
          </a>
        </div>

        <div className="jw-card-sm">
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>2. Masukkan Authorized Redirect URI</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, background: 'var(--bg-page)', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border-color)' }}>
            <code style={{ fontSize: 11.5, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {callbackUrl || 'VITE_SUPABASE_URL belum diisi'}
            </code>
            <button type="button" className="jw-btn-secondary jw-btn-sm" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>
          {copyError && (
            <div className="jw-alert error" style={{ marginTop: 8 }}>{copyError}</div>
          )}
        </div>

        <div className="jw-card-sm">
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>3. Aktifkan Provider Google di Supabase</div>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Buka <strong>Authentication &gt; Providers &gt; Google</strong>, aktifkan, lalu masukkan Client ID &amp; Secret.
          </p>
          <a
            href={supabaseProjectUrl}
            target="_blank"
            rel="noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'var(--primary)', marginTop: 8 }}
          >
            <span>Buka Supabase Auth Providers</span>
            <ExternalLink size={13} />
          </a>
        </div>

        <button type="button" className="jw-btn-primary" onClick={onClose} style={{ width: '100%', marginTop: 6 }}>
          Mengerti &amp; Tutup
        </button>
      </div>
    </BottomSheetModal>
  );
}
