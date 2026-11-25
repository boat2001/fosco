import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icons.jsx';

// ---- Toasts --------------------------------------------------------------------

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((text, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="la-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className={`la-toast la-toast--${t.tone}`}>
            <Icon name={t.tone === 'error' ? 'alert' : 'check'} size={16} />{t.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

// ---- Slide-over sheet for editors (native <dialog>: focus trap, Escape) ----------

export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const headingId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => { if (opener && document.contains(opener)) opener.focus({ preventScroll: true }); };
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="la-sheet"
      aria-labelledby={headingId}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
    >
      <div className="la-sheet__card">
        <header className="la-sheet__head">
          <h2 id={headingId}>{title}</h2>
          <button type="button" className="la-icon-btn" onClick={() => ref.current.close()} aria-label="Close"><Icon name="close" size={18} /></button>
        </header>
        <div className="la-sheet__body">{children}</div>
      </div>
    </dialog>,
    document.body
  );
}

export function timeAgo(value) {
  if (!value) return '';
  const then = new Date(value.replace(' ', 'T') + 'Z').getTime();
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(then).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
