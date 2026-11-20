import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { useNavigate } from "react-router-dom";
import { FaUserCircle } from "react-icons/fa";
import {
  MdOutlineBadge,
  MdOutlineEmail,
  MdOutlineKey,
  MdOutlinePerson,
  MdOutlineLocationOn,
  MdOutlineSettings,
  MdOutlineVerifiedUser,
} from "react-icons/md";
import { useAuth } from "../lib/auth-context";
import { api, safeRequest } from "../lib/api";
import {
  getUserDisplayName,
  getRoleDisplayNameFromUser,
  resolveCollegeInfo,
} from "../lib/Utils";
import "./Account.css";

const LOGIN_PREF_KEY = "colport_admin_login_prefs";

const readLoginPreference = (email) => {
  try {
    const raw = localStorage.getItem(LOGIN_PREF_KEY);
    if (!raw) return { method: "password", channel: "sms" };
    const store = JSON.parse(raw);
    const key = String(email || "").trim().toLowerCase();
    return store[key] || store.__last__ || { method: "password", channel: "sms" };
  } catch {
    return { method: "password", channel: "sms" };
  }
};

const MyAccount = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);

  const college = useMemo(() => resolveCollegeInfo(user), [user]);
  const roleLabel = useMemo(() => getRoleDisplayNameFromUser(user), [user]);
  const displayName = useMemo(() => getUserDisplayName(user), [user]);
  const displayEmail = user?.email || "No email set";

  const preference = useMemo(
    () => {
      const fallback = readLoginPreference(user?.email);
      if (!settings || typeof settings !== "object") return fallback;

      const source = settings.settings || settings.preferences || settings;
      const method = source.authMethod || source.loginMethod || source.method || fallback.method;
      const channel = source.otpChannel || source.channel || source.defaultOtpChannel || fallback.channel;

      return {
        method: String(method || "password").toLowerCase(),
        channel: String(channel || "sms").toLowerCase()
      };
    },
    [settings, user?.email]
  );

  useEffect(() => {
    const loadSettings = async () => {
      const { data } = await safeRequest(() => api.get("/users/me/settings"));
      if (data) {
        setSettings(data);
      }
    };
    loadSettings();
  }, []);

  if (!user) {
    return (
      <div className="account-page">
        <h2>Account details unavailable</h2>
      </div>
    );
  }

  return (
    <div className="account-page">
      <Helmet>
        <title>My Account | Adboard</title>
      </Helmet>

      <section className="account-hero-panel">
        <div className="account-hero-main">
          <span className="account-avatar-shell">
            <FaUserCircle className="account-avatar" />
          </span>
          <div className="account-hero-copy">
            <span className="account-hero-kicker">My account</span>
            <h1>{displayName}</h1>
            <div className="account-hero-line">
              <span className="account-role-pill">{displayEmail}</span>
            </div>
          </div>
        </div>

        <div className="account-quick-actions">
          <button type="button" onClick={() => navigate("/settings")}>
            <MdOutlineSettings />
            Settings
          </button>
        </div>
      </section>

      <section className="account-overview-grid">
        <article className="account-card account-identity-card">
          <div className="account-card-head">
            <h3>Profile details</h3>
            <span className="account-card-tag">Snapshot</span>
          </div>
          <div className="account-detail-grid">
            <div className="account-detail-item">
              <span className="account-row-label"><MdOutlinePerson /> Full name</span>
              <strong>{user.fullName || roleLabel}</strong>
            </div>
            <div className="account-detail-item">
              <span className="account-row-label"><MdOutlineBadge /> Role</span>
              <strong>{roleLabel}</strong>
            </div>
            <div className="account-detail-item">
              <span className="account-row-label"><MdOutlineBadge /> Username</span>
              <strong>{user.username || "Not set"}</strong>
            </div>
            <div className="account-detail-item">
              <span className="account-row-label"><MdOutlineEmail /> Email</span>
              <strong>{user.email || "Not set"}</strong>
            </div>
          </div>
        </article>

        <article className="account-card account-access-card">
          <div className="account-card-head">
            <h3>Institution & access</h3>
            <span className="account-card-tag">Secure</span>
          </div>
          <div className="college-tile">
            <span className="college-logo-wrap">
              <img src={college.logo} alt={college.name} />
            </span>
            <div>
              <p className="college-name">{college.name}</p>
              <p className="college-city">
                <MdOutlineLocationOn />
                {college.city || "Not set"}
              </p>
            </div>
          </div>
          <div className="account-access-pills">
            <span className="account-access-pill">
              <MdOutlineKey />
              {String(preference.method || "password").toUpperCase()}
            </span>
            <span className="account-access-pill">
              <MdOutlineBadge />
              OTP {String(preference.channel || "sms").toUpperCase()}
            </span>
            <span className="account-access-pill status">
              <MdOutlineVerifiedUser />
              Active
            </span>
          </div>
        </article>
      </section>
    </div>
  );
};

export default MyAccount;
