import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ActionFeedback.css";

const SUCCESS_EVENT = "colport:action-success";
const ERROR_EVENT = "colport:action-error";

const ActionFeedbackContext = createContext({
  showSuccess: () => {},
  showError: () => {}
});

const toMessage = (value, fallback) => {
  const text = String(value || "").trim();
  return text || fallback;
};

export function ActionFeedbackProvider({ children, defaultReportPath = "/reported-issues" }) {
  const navigate = useNavigate();
  const [toasts, setToasts] = useState([]);
  const [errorDialog, setErrorDialog] = useState(null);
  const timeoutRefs = useRef(new Map());

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
    const existing = timeoutRefs.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timeoutRefs.current.delete(id);
    }
  }, []);

  const showSuccess = useCallback(
    (message, options = {}) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const duration = Number(options.duration || 3200);
      const next = {
        id,
        message: toMessage(message, "Action completed successfully.")
      };
      setToasts((prev) => [...prev, next].slice(-4));

      const timeoutId = setTimeout(() => dismissToast(id), duration);
      timeoutRefs.current.set(id, timeoutId);
      return id;
    },
    [dismissToast]
  );

  const showError = useCallback((payload = {}) => {
    setErrorDialog({
      title: toMessage(payload.title, "We could not complete that action"),
      message: toMessage(payload.message, "Please try again."),
      retry: typeof payload.retry === "function" ? payload.retry : null,
      onReport: typeof payload.onReport === "function" ? payload.onReport : null,
      reportPath: payload.reportPath || ""
    });
  }, []);

  useEffect(() => {
    const onSuccess = (event) => {
      const detail = event?.detail || {};
      showSuccess(detail.message, { duration: detail.duration });
    };

    const onError = (event) => {
      const detail = event?.detail || {};
      showError(detail);
    };

    window.addEventListener(SUCCESS_EVENT, onSuccess);
    window.addEventListener(ERROR_EVENT, onError);
    return () => {
      window.removeEventListener(SUCCESS_EVENT, onSuccess);
      window.removeEventListener(ERROR_EVENT, onError);
    };
  }, [showError, showSuccess]);

  useEffect(
    () => () => {
      timeoutRefs.current.forEach((timeoutId) => clearTimeout(timeoutId));
      timeoutRefs.current.clear();
    },
    []
  );

  const handleReport = async () => {
    const active = errorDialog;
    if (!active) return;

    if (active.onReport) {
      await Promise.resolve(active.onReport(active));
      setErrorDialog(null);
      return;
    }

    navigate(active.reportPath || defaultReportPath);
    setErrorDialog(null);
  };

  const handleRetry = async () => {
    const active = errorDialog;
    if (!active?.retry) {
      setErrorDialog(null);
      return;
    }
    setErrorDialog(null);
    await Promise.resolve(active.retry());
  };

  const contextValue = useMemo(
    () => ({
      showSuccess,
      showError
    }),
    [showError, showSuccess]
  );

  return (
    <ActionFeedbackContext.Provider value={contextValue}>
      {children}
      <div className="action-feedback-root" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className="action-feedback-toast success">
            <strong>Success</strong>
            <p>{toast.message}</p>
            <button type="button" onClick={() => dismissToast(toast.id)}>
              Dismiss
            </button>
          </div>
        ))}
      </div>

      {errorDialog ? (
        <div className="action-feedback-modal-overlay" role="dialog" aria-modal="true">
          <div className="action-feedback-modal">
            <h3>{errorDialog.title}</h3>
            <p>{errorDialog.message}</p>
            <div className="action-feedback-modal-actions">
              <button type="button" className="btn btn-outline" onClick={handleReport}>
                Report this
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleRetry}
                disabled={!errorDialog.retry}
                title={errorDialog.retry ? "Try this action again" : "Retry unavailable"}
              >
                Try again
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setErrorDialog(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ActionFeedbackContext.Provider>
  );
}

export const useActionFeedback = () => useContext(ActionFeedbackContext);
