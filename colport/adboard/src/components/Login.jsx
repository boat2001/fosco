import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth-context";
import { api } from "../lib/api";
import { roleDefaultRoutes } from "../lib/Utils";
import { Helmet } from "react-helmet";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";
import "./Login.css";

// The college this deployment serves, shown above the app's own name.
const COLLEGE = {
  name: import.meta.env.VITE_COLLEGE_NAME || "",
  logo: import.meta.env.VITE_COLLEGE_LOGO || "",
};


const PREF_KEY = "colport_admin_login_prefs";
const LAST_IDENTIFIER_KEY = "colport_admin_last_identifier";
const DEVICE_LOGIN_KEY = "colport_admin_device_login";
const IDENTIFIER_HISTORY_KEY = "colport_admin_identifier_history";
const DEFAULT_PREF = { method: "password", channel: "sms" };
const MAX_IDENTIFIER_HISTORY = 6;
const OTP_PURPOSE_LOGIN = "login";
const OTP_PURPOSE_PASSWORD_RESET = "password_reset";

const normalizeIdentifier = (value) => String(value || "").trim().toLowerCase();
const alternateChannel = (channel) => (channel === "email" ? "sms" : "email");

const readPrefs = () => {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const readIdentifierHistory = () => {
  try {
    const raw = localStorage.getItem(IDENTIFIER_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

const pushIdentifierHistory = (value) => {
  const identifier = String(value || "").trim();
  if (!identifier) return [];

  const history = readIdentifierHistory();
  const next = [identifier, ...history.filter((item) => item.toLowerCase() !== identifier.toLowerCase())].slice(
    0,
    MAX_IDENTIFIER_HISTORY
  );
  localStorage.setItem(IDENTIFIER_HISTORY_KEY, JSON.stringify(next));
  return next;
};

const resolvePrefs = (identifier) => {
  const store = readPrefs();
  const key = normalizeIdentifier(identifier);
  if (!key) return DEFAULT_PREF;
  return store[key] || store.__last__ || DEFAULT_PREF;
};

const savePrefs = (identifier, pref) => {
  const key = normalizeIdentifier(identifier);
  if (!key) return;
  const nextPref = {
    method: pref?.method === "otp" ? "otp" : "password",
    channel: pref?.channel === "email" ? "email" : "sms"
  };
  const store = readPrefs();
  store[key] = nextPref;
  store.__last__ = nextPref;
  localStorage.setItem(PREF_KEY, JSON.stringify(store));
};

const loginAdmin = async ({ identifier, password }) => {
  return api.post("/auth/admin/login", { identifier, password });
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [identifierSuggestions, setIdentifierSuggestions] = useState([]);
  const [isFirstDeviceLogin, setIsFirstDeviceLogin] = useState(true);
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState({
    login: false,
    new: false,
    confirm: false
  });

  const [preferredChannel, setPreferredChannel] = useState(DEFAULT_PREF.channel);
  const [activeOtpChannel, setActiveOtpChannel] = useState(DEFAULT_PREF.channel);

  const [otpCode, setOtpCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [otpPurpose, setOtpPurpose] = useState(OTP_PURPOSE_LOGIN);
  const [step, setStep] = useState("password"); // request | verify | password | password-setup
  const [otpHint, setOtpHint] = useState("");
  const [devOtpCode, setDevOtpCode] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showRecoveryOptions, setShowRecoveryOptions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [otpFallbackEnabled, setOtpFallbackEnabled] = useState(false);
  const [forceOtpSetup, setForceOtpSetup] = useState(false);
  const [hasPasswordFailure, setHasPasswordFailure] = useState(false);
  const isPasswordResetFlow = otpPurpose === OTP_PURPOSE_PASSWORD_RESET;

  useEffect(() => {
    try {
      const isKnownDevice = localStorage.getItem(DEVICE_LOGIN_KEY) === "1";
      setIsFirstDeviceLogin(!isKnownDevice);
      setIdentifierSuggestions(readIdentifierHistory());
      const lastIdentifier = localStorage.getItem(LAST_IDENTIFIER_KEY);
      // A link from the college website (first sign-in, forgotten password) names the account.
      const linkedIdentifier = new URLSearchParams(window.location.search).get("identifier");
      if (linkedIdentifier) {
        setIdentifier(linkedIdentifier);
      } else if (isKnownDevice && lastIdentifier) {
        setIdentifier(lastIdentifier);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const pref = resolvePrefs(identifier);
    const nextChannel = pref.channel || DEFAULT_PREF.channel;
    setPreferredChannel(nextChannel);
    setActiveOtpChannel(nextChannel);
  }, [identifier, isFirstDeviceLogin]);

  useEffect(() => {
    if (step === "request") {
      setActiveOtpChannel(preferredChannel || DEFAULT_PREF.channel);
    }
  }, [step, preferredChannel]);

  useEffect(() => {
    if (step !== "verify") {
      setShowRecoveryOptions(false);
      return;
    }
    const delay = 5000;
    const timer = setTimeout(() => setShowRecoveryOptions(true), delay);
    return () => clearTimeout(timer);
  }, [step]);

  useEffect(() => {
    if (step !== "verify" || resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [step, resendCooldown]);

  const completeLogin = (session, method = "otp", channel = activeOtpChannel) => {
    const user = session.user || session.data || session;
    login(session);
    try {
      if (user?.collegeId) localStorage.setItem("adboard_college", user.collegeId);
      if (identifier.trim()) {
        localStorage.setItem(LAST_IDENTIFIER_KEY, identifier.trim());
        localStorage.setItem(DEVICE_LOGIN_KEY, "1");
        setIsFirstDeviceLogin(false);
        setIdentifierSuggestions(pushIdentifierHistory(identifier));
      }
    } catch {
      // ignore
    }
    savePrefs(identifier, { method, channel: channel || preferredChannel });
    const resolvedRole = user?.activeRole || user?.mainRole || user?.userType;
    const dest = roleDefaultRoutes[resolvedRole] || "/";
    navigate(dest, { replace: true });
  };

  const requestOtp = async (channelOverride, options = {}) => {
    const { isResend = false, purpose = OTP_PURPOSE_LOGIN } = options;
    const resolvedPurpose =
      purpose === OTP_PURPOSE_PASSWORD_RESET ? OTP_PURPOSE_PASSWORD_RESET : OTP_PURPOSE_LOGIN;
    const selectedChannel = channelOverride || preferredChannel || DEFAULT_PREF.channel;
    setOtpPurpose(resolvedPurpose);
    setStep("verify");
    setShowRecoveryOptions(false);
    setInfoMessage(isResend ? "Requesting a new verification code..." : "Requesting verification code...");
    setOtpHint(`Sending OTP via ${selectedChannel.toUpperCase()}...`);
    setDevOtpCode("");

    const response = await api.post("/auth/admin/request-otp", {
      identifier: identifier.trim(),
      channel: selectedChannel,
      purpose: resolvedPurpose
    });

    const resolvedChannel = (response.channel || selectedChannel || "sms").toLowerCase();
    setPreferredChannel(resolvedChannel);
    setActiveOtpChannel(resolvedChannel);
    setChallengeId(response.challengeId || "");
    setOtpHint(
      `${(response.channel || resolvedChannel).toUpperCase()} - ${response.destination || "check your device"}`
    );
    setDevOtpCode(response.devOtpCode || "");
    setResendCooldown(30);
    setInfoMessage(
      resolvedPurpose === OTP_PURPOSE_PASSWORD_RESET
        ? "Verification code sent. Enter the 6-digit code to continue password reset."
        : "Verification code sent. Enter the 6-digit code to continue."
    );
  };

  const verifyOtp = async () => {
    if (!challengeId) {
      throw new Error("OTP request not ready yet. Please resend OTP.");
    }
    const normalizedOtp = String(otpCode || "").trim();
    if (!/^\d{6}$/.test(normalizedOtp)) {
      throw new Error("Enter the 6-digit OTP sent to your device.");
    }
    const session = await api.post("/auth/admin/verify-otp", {
      challengeId,
      otp: normalizedOtp,
      purpose: otpPurpose
    });
    if (session.requiresPasswordSetup) {
      setSetupToken(session.setupToken || "");
      setStep("password-setup");
      setInfoMessage(
        isPasswordResetFlow
          ? "Create a new password to complete password reset."
          : "Create a secure password to complete sign in."
      );
      return;
    }
    setOtpPurpose(OTP_PURPOSE_LOGIN);
    completeLogin(session, "otp");
  };

  const setPasswordFromOtp = async () => {
    if (String(newPassword || "").length < 8) {
      throw new Error("Use at least 8 characters for your password.");
    }
    if (newPassword !== confirmPassword) {
      throw new Error("Passwords do not match");
    }
    const session = await api.post("/auth/admin/set-password", {
      setupToken,
      newPassword
    });
    setOtpPurpose(OTP_PURPOSE_LOGIN);
    completeLogin(session, "otp");
  };

  const loginWithPassword = async () => {
    const session = await loginAdmin({
      identifier: identifier.trim(),
      password
    });
    completeLogin(session, "password", preferredChannel);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setInfoMessage("");

    if (!identifier.trim()) {
      setErr("Enter your institutional or personal email.");
      return;
    }
    if ((step === "password" || step === "request") && !password.trim()) {
      setErr("Enter your password.");
      return;
    }

    const previousStep = step;
    setLoading(true);
    try {
      if (step === "request") {
        await loginWithPassword();
      } else if (step === "verify") {
        await verifyOtp();
      } else if (step === "password") {
        await loginWithPassword();
      } else {
        await setPasswordFromOtp();
      }
    } catch (error) {
      const rawMessage = error?.message || "Failed to sign in";
      const normalized = String(rawMessage).toLowerCase();

      if (normalized.includes("password setup required")) {
        setForceOtpSetup(true);
        setOtpFallbackEnabled(true);
        try {
          await requestOtp();
          setErr("First-time sign in requires OTP verification. Enter the code sent to you.");
          return;
        } catch (otpError) {
          setErr(otpError?.message || rawMessage);
          return;
        }
      }

      if (normalized.includes("otp recovery is now enabled")) {
        setOtpFallbackEnabled(true);
      }

      if (step === "password" && normalized.includes("invalid credentials")) {
        setHasPasswordFailure(true);
      }

      if (previousStep === "request") setStep("password");
      setErr(rawMessage);
    } finally {
      setLoading(false);
    }
  };

  const requestOtpWithChannel = async (channel) => {
    if (resendCooldown > 0) return;
    setLoading(true);
    setErr("");
    setInfoMessage("");
    try {
      await requestOtp(channel, { isResend: true, purpose: otpPurpose });
    } catch (error) {
      setErr(error.message || "Failed to request OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleIdentifierChange = (event) => {
    setIdentifier(event.target.value);
    setErr("");
    setInfoMessage("");
    setOtpCode("");
    setChallengeId("");
    setSetupToken("");
    setOtpPurpose(OTP_PURPOSE_LOGIN);
    setDevOtpCode("");
    setOtpHint("");
    setResendCooldown(0);
    setOtpFallbackEnabled(false);
    setForceOtpSetup(false);
    setHasPasswordFailure(false);
    if (step !== "password-setup") {
      setStep("password");
    }
  };

  const startOtpFallback = async () => {
    setLoading(true);
    setErr("");
    setInfoMessage("");
    try {
      await requestOtp(preferredChannel, { purpose: OTP_PURPOSE_LOGIN });
    } catch (error) {
      setErr(error?.message || "Failed to request OTP");
    } finally {
      setLoading(false);
    }
  };

  const startForgotPasswordReset = async () => {
    if (!identifier.trim()) {
      setErr("Enter your email address to reset your password.");
      return;
    }
    setLoading(true);
    setErr("");
    setInfoMessage("");
    try {
      await requestOtp(preferredChannel, { purpose: OTP_PURPOSE_PASSWORD_RESET });
    } catch (error) {
      setErr(error?.message || "Failed to start password reset");
    } finally {
      setLoading(false);
    }
  };

  const usingPasswordInput = step === "password" || step === "request";
  const secondaryOtpChannel = alternateChannel(activeOtpChannel || preferredChannel);

  const submitLabel = useMemo(() => {
    if (loading) {
      if (step === "request") {
        return "Signing In...";
      }
      if (step === "verify") return "Verifying Code...";
      if (step === "password") return "Signing In...";
      return "Saving Password...";
    }

    if (step === "request") {
      return "Sign In";
    }
    if (step === "password-setup") {
      return isPasswordResetFlow ? "Reset Password & Continue" : "Set Password & Continue";
    }
    return "Continue";
  }, [isPasswordResetFlow, loading, step]);

  const togglePasswordVisibility = (field) => {
    setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <main className="login-main">
      <Helmet>
        <title>Administrative Login | Adboard</title>
      </Helmet>

      <div className="login-shell">
        <section className="login-brand-panel">
          {COLLEGE.name && (
            <div className="login-college">
              {COLLEGE.logo && <img src={COLLEGE.logo} alt="" />}
              <span>
                <strong>{COLLEGE.name}</strong>
                <small>Staff portal</small>
              </span>
            </div>
          )}
          <div className="login-brand">
            <h1>
              Adb<img src="/adboard/adboard-mark.png" alt="o" />ard
            </h1>
            <p>Administrative command center for modern college operations.</p>
          </div>

          <ul className="login-brand-points">
            <li>Role-aware dashboards for institutional teams.</li>
            <li>Secure OTP and password-based authentication.</li>
            <li>Centralized visibility for announcements and workflows.</li>
          </ul>
        </section>

        <section className="login-card">
          <div className="login-card-head">
            <h2>Sign in to continue</h2>
            <p>Use your authorized email and password.</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <div className="input-div email">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                name="email"
                id="email"
                value={identifier}
                onChange={handleIdentifierChange}
                required
                placeholder="role@college.edu.gh"
                className="input"
                list="adboard-identifier-history"
                autoComplete="username"
              />
              <datalist id="adboard-identifier-history">
                {identifierSuggestions.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              {/* <p className="input-hint">Use the email linked to your admin account.</p> */}
            </div>

            {step === "verify" && (
              <div className="input-div password">
                <label htmlFor="otp-code">Verification Code</label>
                <input
                  type="text"
                  id="otp-code"
                  value={otpCode}
                  onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="input"
                  placeholder="Enter 6-digit code"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
                <p className="input-hint">{otpHint || "Code delivery details will appear here."}</p>
              </div>
            )}

            {usingPasswordInput && (
              <div className="input-div password">
                <label htmlFor="password">Password</label>
                <div className="password-field">
                  <input
                    type={showPassword.login ? "text" : "password"}
                    name="password"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                    className="input"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={showPassword.login ? "Hide password" : "Show password"}
                    aria-pressed={showPassword.login}
                    onClick={() => togglePasswordVisibility("login")}
                  >
                    {showPassword.login ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </div>
            )}

            {step === "password-setup" && (
              <>
                <div className="input-div password">
                  <label htmlFor="new-password">Create Password</label>
                  <div className="password-field">
                    <input
                      type={showPassword.new ? "text" : "password"}
                      id="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      className="input"
                      required
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      aria-label={showPassword.new ? "Hide password" : "Show password"}
                      aria-pressed={showPassword.new}
                      onClick={() => togglePasswordVisibility("new")}
                    >
                      {showPassword.new ? <MdVisibilityOff /> : <MdVisibility />}
                    </button>
                  </div>
                </div>
                <div className="input-div password">
                  <label htmlFor="confirm-password">Confirm Password</label>
                  <div className="password-field">
                    <input
                      type={showPassword.confirm ? "text" : "password"}
                      id="confirm-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className="input"
                      required
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      aria-label={showPassword.confirm ? "Hide password" : "Show password"}
                      aria-pressed={showPassword.confirm}
                      onClick={() => togglePasswordVisibility("confirm")}
                    >
                      {showPassword.confirm ? <MdVisibilityOff /> : <MdVisibility />}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button className="login-submit" disabled={loading} type="submit">
              {submitLabel}
            </button>

            {err && (
              <p className="login-alert error" role="alert">
                {err}
              </p>
            )}
            {!err && infoMessage && (
              <p className="login-alert info" aria-live="polite">
                {infoMessage}
              </p>
            )}
            {devOtpCode && (
              <p className="login-dev-otp" aria-live="polite">
                Dev OTP: <strong>{devOtpCode}</strong>
              </p>
            )}

            <div className="login-problem">
              <p className="help-title">Need help signing in?</p>

              {step === "verify" && !showRecoveryOptions && (
                <p className="help-caption">Recovery options will appear shortly if the code is delayed.</p>
              )}

              {step === "verify" && showRecoveryOptions && (
                <div className="login-help-actions">
                  <button
                    type="button"
                    className="inline-link-btn"
                    onClick={() => {
                      setStep("password");
                      setOtpPurpose(OTP_PURPOSE_LOGIN);
                      setInfoMessage("Use your password to continue.");
                    }}
                  >
                    {isPasswordResetFlow ? "Back to sign in" : "Sign in with password instead"}
                  </button>
                  <button
                    type="button"
                    className="inline-link-btn"
                    disabled={loading || resendCooldown > 0}
                    onClick={() => requestOtpWithChannel(activeOtpChannel || preferredChannel)}
                  >
                    {resendCooldown > 0
                      ? `Resend code in ${resendCooldown}s`
                      : `Resend code via ${(activeOtpChannel || preferredChannel).toUpperCase()}`}
                  </button>
                  <button
                    type="button"
                    className="inline-link-btn"
                    disabled={loading || resendCooldown > 0}
                    onClick={() => requestOtpWithChannel(secondaryOtpChannel)}
                  >
                    Send code via {secondaryOtpChannel.toUpperCase()} instead
                  </button>
                </div>
              )}

              {step === "password" && (
                <div className="login-help-actions">
                  {hasPasswordFailure && (
                    <button
                      type="button"
                      className="inline-link-btn"
                      onClick={startForgotPasswordReset}
                      disabled={loading}
                    >
                      Forgot password? Reset with OTP
                    </button>
                  )}
                  {(otpFallbackEnabled || forceOtpSetup) && (
                    <button
                      type="button"
                      className="inline-link-btn"
                      onClick={startOtpFallback}
                      disabled={loading}
                    >
                      {forceOtpSetup ? "Use OTP to set password" : "Use OTP instead"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
