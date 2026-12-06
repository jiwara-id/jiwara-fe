import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext({
  showToast: () => {},
});

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success', durationMs = 3000) => {
    if (!message) return;
    const id = nextId++;
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      dismiss(id);
    }, durationMs);
  }, [dismiss]);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="jw-toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`jw-toast jw-toast-${t.type}`}>
              {t.type === 'error' ? (
                <AlertCircle size={16} />
              ) : t.type === 'info' ? (
                <Info size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
              <span className="jw-toast-msg">{t.message}</span>
              <button
                type="button"
                className="jw-toast-close"
                onClick={() => dismiss(t.id)}
                aria-label="Tutup notifikasi"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
