import { useState } from 'react';
import { Flag, AlertCircle, CheckCircle2 } from 'lucide-react';
import { REPORT_REASONS, reportContent } from '../../service/forumService';
import BottomSheetModal from '../common/BottomSheetModal';
import { useToast } from '../../context/ToastContext';

const TARGET_LABEL = { POST: 'cerita', ANSWER: 'balasan', ANSWER_COMMENT: 'tanggapan' };

export default function ReportModal({ target, onClose }) {
  const { showToast } = useToast();
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason) return;
    setSending(true);
    setError('');
    try {
      await reportContent(target.type, target.id, reason, description);
      setDone(true);
      showToast('Laporan diterima. Terima kasih sudah menjaga ruang ini.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <BottomSheetModal
      isOpen={Boolean(target)}
      onClose={onClose}
      title={`Laporkan ${TARGET_LABEL[target?.type] || 'konten'}`}
      subtitle="Identitasmu tidak pernah ditampilkan kepada penulis."
      maxWidth={520}
    >
      {done ? (
        <div style={{ textAlign: 'center', padding: '12px 0 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '9999px',
              background: 'var(--green-soft)',
              color: 'var(--green)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle2 size={28} />
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
            Terima kasih sudah menjaga ruang ini tetap aman.
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Tim moderasi Jiwara akan meninjau laporanmu sesegera mungkin.
          </p>
          <button type="button" className="jw-btn-primary" style={{ width: '100%', marginTop: 6 }} onClick={onClose}>
            Tutup
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Apa yang membuat {TARGET_LABEL[target?.type] || 'konten'} ini melanggar rasa aman komunitas?
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {REPORT_REASONS.map((r) => {
              const active = reason === r;
              return (
                <label
                  key={r}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-color)',
                    background: active ? 'var(--primary-light)' : 'var(--bg-page)',
                    fontSize: 13,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={active}
                    onChange={() => setReason(r)}
                    style={{ accentColor: '#4F7259' }}
                  />
                  <span>{r}</span>
                </label>
              );
            })}
          </div>

          <textarea
            className="jw-textarea"
            rows={3}
            maxLength={1000}
            placeholder="Keterangan tambahan (opsional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {reason === 'Konten menyakiti diri' && (
            <div className="jw-alert warning">
              <span>Jika penulis tampak dalam bahaya, kamu juga bisa menyarankan layanan darurat 119 di menu Bantuan &amp; Krisis.</span>
            </div>
          )}

          {error && (
            <div className="jw-alert error">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </span>
            </div>
          )}

          <button type="submit" className="jw-btn-crisis" style={{ width: '100%', minHeight: 48 }} disabled={!reason || sending}>
            <Flag size={15} />
            <span>{sending ? 'Mengirim…' : 'Kirim laporan'}</span>
          </button>
        </form>
      )}
    </BottomSheetModal>
  );
}
