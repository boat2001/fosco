import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from "react-dom";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { api, getStoredTokens, safeRequest } from '../../lib/api';
import { MdLogout } from "react-icons/md";
import { PiX } from "react-icons/pi";
import './Logout.css'; 

function Logout({ showConfirm = true }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cancelButtonRef = useRef(null);

  const accountLabel = useMemo(() => {
    const firstName = String(user?.firstName || "").trim();
    const indexNo = String(
      user?.indexNo ||
      user?.indexNumber ||
      user?.studentId ||
      user?.index_no ||
      ""
    ).trim();

    if (firstName && indexNo) return `${firstName} (${indexNo})`;
    if (firstName) return firstName;
    if (indexNo) return indexNo;
    if (user?.email) return String(user.email);
    return "your account";
  }, [
    user?.email,
    user?.firstName,
    user?.indexNo,
    user?.indexNumber,
    user?.index_no,
    user?.studentId
  ]);

  const handleLogout = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const refreshToken = getStoredTokens()?.refreshToken;
      const payload = refreshToken ? { refreshToken } : undefined;
      const { error } = await safeRequest(() => api.post('/auth/logout', payload));
      const logoutMessage = error
        ? "Signed out on this device. We could not sync server logout, but your account is safe."
        : "Signed out successfully. See you soon.";
      setShowModal(false);
      logout();
      navigate('/login', { replace: true, state: { logoutMessage } });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClick = () => {
    if (showConfirm) {
      setShowModal(true);
    } else {
      handleLogout();
    }
  };

  useEffect(() => {
    if (!showModal) return undefined;
    if (typeof document !== "undefined") {
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const focusTimer = setTimeout(() => {
        cancelButtonRef.current?.focus();
      }, 0);

      const handleEscape = (event) => {
        if (event.key === "Escape" && !isSubmitting) {
          setShowModal(false);
        }
      };

      document.addEventListener("keydown", handleEscape);
      return () => {
        clearTimeout(focusTimer);
        document.body.style.overflow = previousOverflow;
        document.removeEventListener("keydown", handleEscape);
      };
    }
    return undefined;
  }, [showModal, isSubmitting]);

  return (
    <>
      <button 
        className='logout-btn logout-btn-menu'
        onClick={handleClick}
        title="Log out of Howfar"
        aria-haspopup={showConfirm ? "dialog" : undefined}
      >
        <span className="logout-btn-icon-wrap">
          <MdLogout />
        </span>
        <span>Log out</span>
      </button>

      {/* Confirmation Modal */}
      {showModal && typeof document !== "undefined" && createPortal(
        <div className="logout-modal-overlay" onClick={() => !isSubmitting && setShowModal(false)}>
          <div
            className="logout-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            aria-describedby="logout-modal-description"
          >
            <div className="logout-modal-header">
              <div className="logout-modal-title-row">
                <span className="logout-modal-icon">
                  <MdLogout />
                </span>
                <div className="logout-modal-heading">
                  <h3 id="logout-modal-title">Log out now?</h3>
                  <p className="logout-modal-eyebrow">Signed in as {accountLabel}</p>
                </div>
              </div>
              <button
                className="logout-modal-close"
                onClick={() => setShowModal(false)}
                aria-label="Close"
                disabled={isSubmitting}
              >
                <PiX />
              </button>
            </div>
            <div id="logout-modal-description">
              <p className="logout-modal-message">
                You will be signed out from this browser only and returned to the login page.
              </p>
              <p className="logout-session-note">
                Make sure any draft messages or unsaved edits are completed first.
              </p>
            </div>
            <div className="logout-modal-actions">
              <button 
                ref={cancelButtonRef}
                className="logout-cancel-btn"
                onClick={() => setShowModal(false)}
                disabled={isSubmitting}
              >
                Stay signed in
              </button>
              <button 
                className="logout-confirm-btn"
                onClick={handleLogout}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Logging out..." : "Log out now"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

export default Logout;
