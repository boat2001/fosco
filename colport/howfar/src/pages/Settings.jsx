import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { FaCheck, FaExclamationTriangle } from "react-icons/fa";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";
import { api, safeRequest } from "../lib/api";
import "./Settings.css";

const formatRelativeTime = (value) => {
  if (!value) return "Unknown";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "Unknown";

  const diffMs = Date.now() - then;
  const diffMinutes = Math.round(diffMs / 60000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;

  return new Date(value).toLocaleDateString();
};

const describeDevice = (userAgent) => {
  const ua = String(userAgent || "");
  if (!ua) return "Unknown device";
  if (/android/i.test(ua)) return "Android device";
  if (/iphone|ipad/i.test(ua)) return "iOS device";
  if (/windows/i.test(ua)) return "Windows computer";
  if (/mac os/i.test(ua)) return "Mac computer";
  if (/linux/i.test(ua)) return "Linux computer";
  return "Unknown device";
};

export default function Settings() {
  const [isPasswordUpdating, setIsPasswordUpdating] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [password, setPassword] = useState({
    current: "",
    next: "",
    confirm: ""
  });
  const [showPassword, setShowPassword] = useState({
    current: false,
    next: false,
    confirm: false
  });

  const [sessions, setSessions] = useState([]);
  const [isSessionsLoading, setIsSessionsLoading] = useState(true);
  const [revokingSessionId, setRevokingSessionId] = useState("");

  const loadSessions = async () => {
    setIsSessionsLoading(true);
    const { data } = await safeRequest(() => api.get("/users/me/sessions"));
    setSessions(Array.isArray(data) ? data : []);
    setIsSessionsLoading(false);
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleRevokeSession = async (sessionId) => {
    setRevokingSessionId(sessionId);
    const { error } = await safeRequest(() => api.del(`/users/me/sessions/${sessionId}`), {
      errorTitle: "Could not sign out that device",
      reportPath: "/help",
      allowRetry: true
    });
    setRevokingSessionId("");
    if (!error) {
      setSessions((prev) => prev.filter((session) => session.id !== sessionId));
    }
  };

  const handlePasswordChange = async () => {
    setMessage({ type: "", text: "" });

    if (!password.current || !password.next || !password.confirm) {
      setMessage({ type: "error", text: "Please complete all password fields." });
      return;
    }

    if (password.next.length < 8) {
      setMessage({ type: "error", text: "New password must be at least 8 characters." });
      return;
    }

    if (password.next !== password.confirm) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }

    setIsPasswordUpdating(true);

    const { error } = await safeRequest(
      () =>
        api.post("/auth/change-password", {
          currentPassword: password.current,
          newPassword: password.next
        }),
      {
        successMessage: "Password reset successful.",
        errorTitle: "Could not reset password",
        reportPath: "/help",
        allowRetry: true
      }
    );

    setIsPasswordUpdating(false);

    if (error) {
      setMessage({ type: "error", text: error });
      return;
    }

    setPassword({ current: "", next: "", confirm: "" });
    setMessage({ type: "success", text: "Password reset successful." });
    setTimeout(() => setMessage({ type: "", text: "" }), 2500);
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <main className="main settings-page settings-mvp">
      <Helmet>
        <title>Settings | Howfar</title>
      </Helmet>

      <div className="settings-header">
        <div className="settings-mvp-title-wrap">
          <h1 className="page-head">Settings</h1>
          <p className="settings-mvp-subtitle">Control your account security and sign-in safety.</p>
        </div>
      </div>

      <div className="greeting">
        <span>Manage your account security.</span>
      </div>

      <hr />

      <section className="settings-mvp-shell settings-mvp-shell-grid">
        {message.text ? (
          <div className={`message ${message.type}`}>
            {message.type === "success" ? <FaCheck /> : <FaExclamationTriangle />}
            <span>{message.text}</span>
          </div>
        ) : null}

        <div className="settings-mvp-columns">
          <div className="settings-mvp-column">
            <div className="settings-mvp-card settings-mvp-password-card">
              <h2>Reset Password</h2>

              <label className="settings-mvp-field settings-mvp-password">
                <span>Current Password</span>
                <div className="settings-mvp-password-field">
                  <input
                    type={showPassword.current ? "text" : "password"}
                    value={password.current}
                    onChange={(event) => setPassword((prev) => ({ ...prev, current: event.target.value }))}
                    placeholder="Current password"
                    disabled={isPasswordUpdating}
                  />
                  <button
                    type="button"
                    className="settings-mvp-password-toggle"
                    onClick={() => togglePasswordVisibility("current")}
                    aria-label={showPassword.current ? "Hide current password" : "Show current password"}
                  >
                    {showPassword.current ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </label>

              <label className="settings-mvp-field settings-mvp-password">
                <span>New Password</span>
                <div className="settings-mvp-password-field">
                  <input
                    type={showPassword.next ? "text" : "password"}
                    value={password.next}
                    onChange={(event) => setPassword((prev) => ({ ...prev, next: event.target.value }))}
                    placeholder="New password (min 8 chars)"
                    disabled={isPasswordUpdating}
                  />
                  <button
                    type="button"
                    className="settings-mvp-password-toggle"
                    onClick={() => togglePasswordVisibility("next")}
                    aria-label={showPassword.next ? "Hide new password" : "Show new password"}
                  >
                    {showPassword.next ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </label>

              <label className="settings-mvp-field settings-mvp-password">
                <span>Confirm New Password</span>
                <div className="settings-mvp-password-field">
                  <input
                    type={showPassword.confirm ? "text" : "password"}
                    value={password.confirm}
                    onChange={(event) => setPassword((prev) => ({ ...prev, confirm: event.target.value }))}
                    placeholder="Confirm new password"
                    disabled={isPasswordUpdating}
                  />
                  <button
                    type="button"
                    className="settings-mvp-password-toggle"
                    onClick={() => togglePasswordVisibility("confirm")}
                    aria-label={showPassword.confirm ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showPassword.confirm ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </label>

              <div className="settings-mvp-actions">
                <button
                  type="button"
                  className="btn btn-outline settings-mvp-password-btn"
                  onClick={handlePasswordChange}
                  disabled={isPasswordUpdating}
                >
                  {isPasswordUpdating ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </div>
          </div>

          <div className="settings-mvp-column">
            <div className="settings-mvp-card settings-mvp-sessions-card">
              <h2>Signed-in Devices</h2>

              {isSessionsLoading ? (
                <p className="settings-mvp-sessions-empty">Loading devices...</p>
              ) : sessions.length === 0 ? (
                <p className="settings-mvp-sessions-empty">No active sessions found.</p>
              ) : (
                <ul className="settings-mvp-sessions-list">
                  {sessions.map((session) => (
                    <li key={session.id} className="settings-mvp-session-row">
                      <div className="settings-mvp-session-info">
                        <strong>{describeDevice(session.userAgent)}</strong>
                        <span>
                          {session.ip ? `${session.ip} · ` : ""}
                          Last active {formatRelativeTime(session.lastUsedAt)}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline settings-mvp-session-revoke"
                        onClick={() => handleRevokeSession(session.id)}
                        disabled={revokingSessionId === session.id}
                      >
                        {revokingSessionId === session.id ? "Signing out..." : "Sign out"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="settings-mvp-sessions-hint">
                Signing out a device ends that session immediately. If you don&apos;t recognize one, sign it out and reset your password.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
