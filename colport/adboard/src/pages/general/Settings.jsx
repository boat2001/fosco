import { useEffect, useState, useCallback, useMemo } from "react";
import { Helmet } from "react-helmet";
import {
  PiUserCircle,
  PiLockKey,
  PiDesktop,
  PiArrowClockwise,
  PiCheckCircle,
  PiWarningCircle
} from "react-icons/pi";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";
import PageHeader from "../../components/ui/PageHeader";
import "../MvpPages.css";
import "../GeneralModules.css";
import { api, safeRequest } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";

const defaultSettings = {
  profile: {
    fullName: "",
    email: "",
    phone: ""
  },
  sessions: []
};

const normalizeSession = (session, index = 0) => ({
  id: session.id || session._id || `sess-${index}`,
  device: session.device || session.userAgent || "Unknown device",
  location: session.location || session.ipLocation || "Unknown location",
  lastActive: session.lastActive || session.updatedAt || "Unknown"
});

const buildFullName = (user = {}) => {
  const fromNames = [user.title, user.firstName, user.lastName]
    .filter(Boolean)
    .map((part) => String(part).trim())
    .filter(Boolean)
    .join(" ")
    .trim();
  return fromNames || user.fullName || user.username || "";
};

const splitFullName = (value = "") => {
  const clean = String(value).trim().replace(/\s+/g, " ");
  if (!clean) return { firstName: "", lastName: "" };

  const parts = clean.split(" ");
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" };
  }

  return {
    firstName: parts.slice(0, -1).join(" "),
    lastName: parts[parts.length - 1]
  };
};

const normalizeSettings = ({ settingsData, userData, sessionsData }) => {
  const profileFromSettings = settingsData?.profile || {};

  return {
    profile: {
      fullName: profileFromSettings.fullName || buildFullName(userData),
      email: userData?.email || profileFromSettings.email || "",
      phone: userData?.phone || profileFromSettings.phone || ""
    },
    sessions: Array.isArray(sessionsData)
      ? sessionsData.map((session, index) => normalizeSession(session, index))
      : []
  };
};

const cloneSettings = (value) => ({
  profile: { ...(value?.profile || defaultSettings.profile) },
  sessions: Array.isArray(value?.sessions) ? [...value.sessions] : []
});

const snapshotSettings = (value) =>
  JSON.stringify({
    profile: value.profile
  });

const formatSessionTime = (value) => {
  if (!value) return "Unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
};

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [settings, setSettings] = useState(defaultSettings);
  const [initialSettings, setInitialSettings] = useState(defaultSettings);
  const [password, setPassword] = useState({
    current: "",
    next: "",
    confirm: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPasswordUpdating, setIsPasswordUpdating] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState({
    current: false,
    next: false,
    confirm: false
  });

  const loadSettings = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError("");

    const [profileResult, settingsResult, sessionsResult] = await Promise.all([
      safeRequest(() => api.get("/users/me")),
      safeRequest(() => api.get("/users/me/settings")),
      safeRequest(() => api.get("/users/me/sessions"))
    ]);

    const profileData = profileResult.data || user || null;
    const settingsData = settingsResult.data || {};
    const sessionsData = Array.isArray(sessionsResult.data)
      ? sessionsResult.data
      : Array.isArray(settingsData.sessions)
        ? settingsData.sessions
        : [];

    if (profileData || settingsResult.data || sessionsResult.data) {
      const normalized = normalizeSettings({
        settingsData,
        userData: profileData,
        sessionsData
      });
      setSettings(normalized);
      setInitialSettings(cloneSettings(normalized));
    } else {
      setError(profileResult.error || settingsResult.error || sessionsResult.error || "Could not load settings.");
    }

    if (silent) {
      setIsRefreshing(false);
    } else {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const hasUnsavedChanges = useMemo(
    () => snapshotSettings(settings) !== snapshotSettings(initialSettings),
    [settings, initialSettings]
  );

  const handleSave = async () => {
    setError("");
    setNotice("");

    const fullName = settings.profile.fullName.trim().replace(/\s+/g, " ");
    if (!fullName) {
      setError("Full name is required.");
      return;
    }

    const { firstName, lastName } = splitFullName(fullName);
    if (!firstName) {
      setError("Enter a valid full name.");
      return;
    }

    setIsSaving(true);

    const phone = settings.profile.phone.trim();

    const [profileUpdateResult, settingsUpdateResult] = await Promise.all([
      safeRequest(() =>
        api.patch("/users/me", {
          firstName,
          lastName,
          phone
        })
      ),
      safeRequest(() =>
        api.put("/users/me/settings", {
          profile: {
            fullName,
            email: settings.profile.email,
            phone
          }
        })
      )
    ]);

    setIsSaving(false);

    if (profileUpdateResult.error || settingsUpdateResult.error) {
      setError(profileUpdateResult.error || settingsUpdateResult.error || "Could not save settings.");
      return;
    }

    const updatedProfile = {
      ...settings.profile,
      fullName,
      phone
    };

    setSettings((prev) => ({ ...prev, profile: updatedProfile }));
    setInitialSettings((prev) => ({ ...prev, profile: updatedProfile }));

    const userPatch = profileUpdateResult.data || {};
    updateUser?.({
      ...userPatch,
      fullName
    });

    setNotice("Settings saved successfully.");
  };

  const handlePasswordUpdate = async () => {
    setError("");
    setNotice("");

    if (!password.current || !password.next || !password.confirm) {
      setError("Please complete all password fields.");
      return;
    }

    if (password.next.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (password.next !== password.confirm) {
      setError("New passwords do not match.");
      return;
    }

    setIsPasswordUpdating(true);

    const { error: updateError } = await safeRequest(() =>
      api.post("/auth/change-password", {
        currentPassword: password.current,
        newPassword: password.next
      })
    );

    setIsPasswordUpdating(false);

    if (updateError) {
      setError(updateError);
      return;
    }

    setPassword({ current: "", next: "", confirm: "" });
    setNotice("Password updated successfully.");
  };

  const revokeSession = async (id) => {
    if (!window.confirm("Revoke this session now?")) return;

    setError("");
    setNotice("");
    setRevokingSessionId(id);

    const { error: revokeError } = await safeRequest(() => api.del(`/users/me/sessions/${id}`));

    setRevokingSessionId("");

    if (revokeError) {
      setError(revokeError);
      return;
    }

    setSettings((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((session) => session.id !== id)
    }));
    setInitialSettings((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((session) => session.id !== id)
    }));

    setNotice("Session revoked.");
  };

  const discardChanges = () => {
    setSettings((prev) => ({
      ...cloneSettings(initialSettings),
      sessions: prev.sessions
    }));
    setError("");
    setNotice("Unsaved changes discarded.");
  };

  const formDisabled = isLoading || isSaving;
  const togglePasswordVisibility = (field) => {
    setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const profileFilledCount = useMemo(
    () => [settings.profile.fullName, settings.profile.email, settings.profile.phone]
      .filter((value) => String(value || "").trim()).length,
    [settings.profile.email, settings.profile.fullName, settings.profile.phone]
  );

  return (
    <main className="adboard-settings-page">
      <Helmet>
        <title>Settings | Adboard</title>
      </Helmet>
      <div className="general-module-page-shell settings-page-shell">
        <PageHeader
          title="Settings"
          subtitle="Manage account profile, password security, and active sessions."
          actions={
            <div className="settings-header-actions">
              <div className="settings-summary-strip">
                <span className="settings-summary-pill">Profile completion {profileFilledCount}/3</span>
                <span className="settings-summary-pill">
                  {settings.sessions.length} active session{settings.sessions.length === 1 ? "" : "s"}
                </span>
                <span className={`settings-summary-pill${hasUnsavedChanges ? " warning" : " success"}`}>
                  {hasUnsavedChanges ? <PiWarningCircle /> : <PiCheckCircle />}
                  {hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
                </span>
              </div>
              <span className="settings-header-actions-divider" aria-hidden="true" />
              <button
                className="btn btn-outline"
                onClick={() => loadSettings({ silent: true })}
                disabled={isRefreshing || isLoading}
              >
                <PiArrowClockwise /> {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          }
        />

        {notice && <div className="mvp-inline-alert success">{notice}</div>}
        {error && <div className="mvp-inline-alert error">{error}</div>}

        <div className="mvp-grid cols-2 settings-grid">
          <div className="mvp-card settings-panel settings-top-panel settings-profile-panel">
            <div className="settings-section-head">
              <div className="settings-card-title">
                <PiUserCircle /> Profile
              </div>
              <span className="settings-section-badge">{profileFilledCount}/3 complete</span>
            </div>
            <div className="mvp-form-grid settings-profile-grid">
              <label className="settings-field">
                <span>Full name</span>
                <input
                  className="mvp-input"
                  value={settings.profile.fullName}
                  disabled={formDisabled}
                  onChange={(event) =>
                    setSettings((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, fullName: event.target.value }
                    }))
                  }
                  placeholder="Full name"
                />
              </label>
              <label className="settings-field">
                <span>Email</span>
                <input
                  className="mvp-input"
                  value={settings.profile.email}
                  disabled
                  readOnly
                  placeholder="Email"
                />
              </label>
              <label className="settings-field settings-field-full">
                <span>Phone</span>
                <input
                  className="mvp-input"
                  value={settings.profile.phone}
                  disabled={formDisabled}
                  onChange={(event) =>
                    setSettings((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, phone: event.target.value }
                    }))
                  }
                  placeholder="Phone"
                />
              </label>
            </div>
          </div>

          <div className="mvp-card settings-panel settings-top-panel settings-security-panel">
            <div className="settings-section-head">
              <div className="settings-card-title">
                <PiLockKey /> Security
              </div>
              <span className="settings-section-badge">Password</span>
            </div>
            <div className="mvp-form-grid settings-security-grid">
              <label className="settings-field settings-field-full">
                <span>Current password</span>
                <div className="settings-password-field">
                  <input
                    className="mvp-input"
                    type={showPassword.current ? "text" : "password"}
                    placeholder="Current password"
                    value={password.current}
                    disabled={isPasswordUpdating}
                    onChange={(event) =>
                      setPassword((prev) => ({ ...prev, current: event.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="settings-password-toggle"
                    aria-label={showPassword.current ? "Hide current password" : "Show current password"}
                    onClick={() => togglePasswordVisibility("current")}
                  >
                    {showPassword.current ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </label>
              <label className="settings-field">
                <span>New password</span>
                <div className="settings-password-field">
                  <input
                    className="mvp-input"
                    type={showPassword.next ? "text" : "password"}
                    placeholder="New password"
                    value={password.next}
                    disabled={isPasswordUpdating}
                    onChange={(event) =>
                      setPassword((prev) => ({ ...prev, next: event.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="settings-password-toggle"
                    aria-label={showPassword.next ? "Hide new password" : "Show new password"}
                    onClick={() => togglePasswordVisibility("next")}
                  >
                    {showPassword.next ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </label>
              <label className="settings-field">
                <span>Confirm new password</span>
                <div className="settings-password-field">
                  <input
                    className="mvp-input"
                    type={showPassword.confirm ? "text" : "password"}
                    placeholder="Confirm new password"
                    value={password.confirm}
                    disabled={isPasswordUpdating}
                    onChange={(event) =>
                      setPassword((prev) => ({ ...prev, confirm: event.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="settings-password-toggle"
                    aria-label={showPassword.confirm ? "Hide confirm password" : "Show confirm password"}
                    onClick={() => togglePasswordVisibility("confirm")}
                  >
                    {showPassword.confirm ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </label>
            </div>
            <div className="mvp-form-actions settings-security-actions">
              <button className="btn btn-primary" onClick={handlePasswordUpdate} disabled={isPasswordUpdating}>
                {isPasswordUpdating ? "Updating..." : "Update password"}
              </button>
            </div>
          </div>
        </div>

        <div className="mvp-card settings-panel settings-sessions-panel">
          <div className="settings-section-head">
            <div className="settings-card-title">
              <PiDesktop /> Active sessions
            </div>
            <span className="settings-section-badge">
              {settings.sessions.length} device{settings.sessions.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="settings-session-list">
            {settings.sessions.map((session) => (
              <article key={session.id} className="settings-session-item">
                <div className="settings-session-icon">
                  <PiDesktop />
                </div>
                <div className="settings-session-main">
                  <strong className="settings-session-device">{session.device}</strong>
                  <div className="settings-session-facts">
                    <span className="settings-session-fact">{session.location}</span>
                    <span className="settings-session-fact settings-session-fact-quiet">
                      Last active {formatSessionTime(session.lastActive)}
                    </span>
                  </div>
                </div>
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => revokeSession(session.id)}
                  disabled={revokingSessionId === session.id}
                >
                  {revokingSessionId === session.id ? "Revoking..." : "Revoke"}
                </button>
              </article>
            ))}
            {settings.sessions.length === 0 && (
              <div className="settings-session-empty">
                <strong>No active sessions.</strong>
                <p>Your account is not reporting any additional device activity right now.</p>
              </div>
            )}
          </div>
        </div>

        <div className="settings-page-actions">
          <div className="settings-actions-status">
            <strong>{hasUnsavedChanges ? "Review before leaving" : "Profile is up to date"}</strong>
            <span>
              {hasUnsavedChanges
                ? "Your profile edits have not been saved yet."
                : "No pending profile changes need attention."}
            </span>
          </div>
          <div className="settings-actions-buttons">
            <button
              className="btn btn-outline"
              onClick={discardChanges}
              disabled={!hasUnsavedChanges || formDisabled}
            >
              Discard changes
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={formDisabled || !hasUnsavedChanges}
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
