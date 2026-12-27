import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ICONS = {
  success: <CheckCircle2 size={17} color="#047857" />,
  error: <AlertCircle size={17} color="#be123c" />,
  warning: <AlertCircle size={17} color="#b45309" />,
  info: <Info size={17} color="#1d4ed8" />,
};

export function ToastContainer({ toasts = [], onDismiss }) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type}`}>
          <span style={{ flexShrink: 0, marginTop: 1 }}>{ICONS[toast.type] || ICONS.info}</span>
          <span style={{ color: '#0f172a', lineHeight: 1.4 }}>{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => onDismiss?.(toast.id)}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
