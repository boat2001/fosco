import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth-context";
import { api, safeRequest } from "../lib/api";
import { getRoleDisplayNameFromUser, getUserDisplayName } from "../lib/Utils";
import { MdLogout } from "react-icons/md";
import "./Logout.css";

function Logout({ showConfirm = true, userName = "", onLoggedOut }) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!showModal) return;
    const handleEsc = (event) => {
      if (event.key === "Escape" && !isSubmitting) {
        setShowModal(false);
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [showModal, isSubmitting]);

  const handleLogout = async () => {
    setIsSubmitting(true);
    await safeRequest(() => api.post("/auth/logout"));

    logout();
    onLoggedOut?.();
    navigate("/", { replace: true });
  };

  const handleClick = () => {
    if (showConfirm) {
      setShowModal(true);
    } else {
      handleLogout();
    }
  };

  const resolvedName = userName || getUserDisplayName(user);
  const resolvedRole = getRoleDisplayNameFromUser(user);

  return (
    <>
      <button
        type="button"
        className="logout-btn"
        onClick={handleClick}
        title="Sign out"
      >
        <MdLogout /> Sign Out
      </button>

      {showModal && (
        <div
          className="logout-modal-overlay"
          onClick={() => {
            if (!isSubmitting) setShowModal(false);
          }}
          role="presentation"
        >
          <div className="logout-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Confirm Sign Out</h3>
            <p className="logout-message">
              You are signing out as <strong>{resolvedRole}</strong>.
            </p>
            <p className="logout-subtext">
              Signed in as {resolvedName}. Any unsaved updates in open pages will be lost.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setShowModal(false)}
                disabled={isSubmitting}
              >
                Stay Signed In
              </button>
              <button
                type="button"
                className="btn-confirm"
                onClick={handleLogout}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Signing Out..." : "Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Logout;
