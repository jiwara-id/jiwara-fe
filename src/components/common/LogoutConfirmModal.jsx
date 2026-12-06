import { LogOut } from 'lucide-react';
import BottomSheetModal from '../common/BottomSheetModal';

export default function LogoutConfirmModal({
  user,
  onConfirm,
  onCancel,
  isSubmitting = false,
}) {
  return (
    <BottomSheetModal
      isOpen
      onClose={() => !isSubmitting && onCancel?.()}
      title="Keluar dari Jiwara?"
      subtitle="Kamu selalu bisa masuk kembali kapan pun kamu butuh ruang."
      maxWidth={440}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {user?.email && (
          <div
            style={{
              background: 'var(--bg-page)',
              border: '1px solid var(--border-color)',
              borderRadius: 14,
              padding: '12px 14px',
              fontSize: 13,
              color: 'var(--text-muted)',
            }}
          >
            Masuk sebagai <strong style={{ color: 'var(--text-main)' }}>{user.name || user.email}</strong>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="jw-btn-secondary"
            style={{ flex: 1 }}
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Tetap di sini
          </button>
          <button
            type="button"
            className="jw-btn-crisis"
            style={{ flex: 1, minHeight: 46 }}
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            <LogOut size={16} />
            <span>{isSubmitting ? 'Keluar…' : 'Keluar'}</span>
          </button>
        </div>
      </div>
    </BottomSheetModal>
  );
}
