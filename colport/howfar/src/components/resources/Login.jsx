import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext";
import { api } from "../../lib/api";
import { roleDefaultRoutes } from "../../lib/Utils";
import { Helmet } from "react-helmet";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";
import "./Login.css";

// The college this deployment serves, shown above the app's own name.
const COLLEGE = {
  name: import.meta.env.VITE_COLLEGE_NAME || "",
  logo: import.meta.env.VITE_COLLEGE_LOGO || "",
};


const PREF_KEY = "colport_student_login_prefs";
const LAST_IDENTIFIER_KEY = "colport_last_identifier";
const DEVICE_LOGIN_KEY = "colport_student_device_login";
const IDENTIFIER_HISTORY_KEY = "colport_student_identifier_history";
const DEFAULT_PREF = { method: "password", channel: "sms" };
const OTP_HELP_DELAY_MS = 50000;
const OTP_RESEND_COOLDOWN_MS = 100000;
const OTP_LENGTH = 6;
const PASSWORD_MIN_LENGTH = 8;
const MAX_IDENTIFIER_HISTORY = 6;
const INDEX_NUMBER_PATTERN = /^[A-Z0-9]{2,12}(?:\/[A-Z0-9]{1,12}){2,6}$/;
const APPLICATION_NUMBER_PATTERN = /^\d{5,12}$/;
const INDEX_NUMBER_EXAMPLE = "FSCE/PRI/21/0048";
const OTP_PURPOSE_LOGIN = "login";
const OTP_PURPOSE_PASSWORD_RESET = "password_reset";

const normalizeIdentifier = (value) => String(value || "").trim().toLowerCase();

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

const loginStudent = async ({ identifier, password }) => {
  return api.post("/auth/student/login", { identifier, password });
};

const formatSecondsLabel = (seconds) => {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

const validateStudentIdentifierFormat = (value) => {
  const raw = String(value || "").trim();
  const compact = raw.replace(/\s+/g, "");
  if (!compact) return "Identifier is required.";

  if (APPLICATION_NUMBER_PATTERN.test(compact)) return "";
  if (INDEX_NUMBER_PATTERN.test(compact.toUpperCase())) return "";

  if (/^\d+$/.test(compact)) {
    return "Application number must be 5 to 12 digits.";
  }

  if (compact.includes("/")) {
    return `Index number format is invalid. Use format like ${INDEX_NUMBER_EXAMPLE}.`;
  }

  if (/[A-Za-z]/.test(compact)) {
    return `Index number format is invalid. Include slashes, e.g. ${INDEX_NUMBER_EXAMPLE}.`;
  }

  return `Identifier format is invalid. Use index number like (${INDEX_NUMBER_EXAMPLE}) or application number (5 to 12 digits).`;
};

const getFriendlyErrorMessage = (errorMessage) => {
  const message = String(errorMessage || "").trim();
  const normalized = message.toLowerCase();

  if (!message) return "We could not sign you in. Please try again.";
  if (normalized.includes("invalid credentials")) {
    return "Your ID or password is incorrect. Check it and try again.";
  }
  if (normalized.includes("invalid otp")) {
    return "That OTP is not correct. Re-enter the latest code and try again.";
  }
  if (normalized.includes("otp challenge expired")) {
    return "That OTP has expired. Request a new code and continue.";
  }
  if (normalized.includes("otp challenge already used")) {
    return "That OTP has already been used. Request a fresh code.";
  }
  if (normalized.includes("user not found")) {
    return "We could not find a student account with that identifier.";
  }
  if (normalized.includes("unable to resolve college")) {
    return "We could not match that identifier to your college. Try your official school details.";
  }
  if (normalized.includes("no phone/email destination")) {
    return "No phone or email is linked for OTP. Use password login or contact support.";
  }
  if (normalized.includes("too many authentication attempts")) {
    return "Too many attempts right now. Please wait a few minutes and try again.";
  }
  if (normalized.includes("otp recovery is now enabled")) {
    return "Too many failed password attempts. OTP fallback is now available.";
  }
  if (normalized.includes("password sign-in is required")) {
    return "Sign in with password first. OTP unlocks after three failed password attempts.";
  }
  if (normalized.includes("password setup required")) {
    return "First-time sign in requires OTP verification before setting your password.";
  }
  if (normalized.includes("invalid index number format")) {
    return `Index number format is invalid. Use ${INDEX_NUMBER_EXAMPLE}.`;
  }
  if (normalized.includes("invalid application number format")) {
    return "Application number format is invalid. It must be 5 to 12 digits.";
  }
  if (normalized.includes("invalid identifier format")) {
    return `Identifier format is invalid. Use index number (${INDEX_NUMBER_EXAMPLE}) or application number (5 to 12 digits).`;
  }
  if (normalized.includes("failed to fetch")) {
    return "Unable to reach the server. Check your connection and try again.";
  }

  return message;
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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

  const [preferredMethod, setPreferredMethod] = useState(DEFAULT_PREF.method);
  const [preferredChannel, setPreferredChannel] = useState(DEFAULT_PREF.channel);
  const [activeOtpChannel, setActiveOtpChannel] = useState(DEFAULT_PREF.channel);

  const [otpCode, setOtpCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [otpPurpose, setOtpPurpose] = useState(OTP_PURPOSE_LOGIN);
  const [step, setStep] = useState("password"); // request | verify | password | password-setup
  const [otpHint, setOtpHint] = useState("");
  const [devOtpCode, setDevOtpCode] = useState("");
  const [showRecoveryOptions, setShowRecoveryOptions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [logoutNotice, setLogoutNotice] = useState("");
  const [otpFallbackEnabled, setOtpFallbackEnabled] = useState(false);
  const [forceOtpSetup, setForceOtpSetup] = useState(false);
  const [hasPasswordFailure, setHasPasswordFailure] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [otpRequestedAt, setOtpRequestedAt] = useState(0);
  const [clockMs, setClockMs] = useState(Date.now());
  const isPasswordResetFlow = otpPurpose === OTP_PURPOSE_PASSWORD_RESET;

  const identifierInputRef = useRef(null);
  const otpInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const newPasswordInputRef = useRef(null);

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
    const message = location.state?.logoutMessage;
    if (!message) return;
    setLogoutNotice(String(message));
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const pref = resolvePrefs(identifier);
    const nextChannel = pref.channel || DEFAULT_PREF.channel;
    setPreferredMethod(isFirstDeviceLogin ? pref.method || DEFAULT_PREF.method : "password");
    setPreferredChannel(nextChannel);
    if (step !== "verify") {
      setActiveOtpChannel(nextChannel);
    }
  }, [identifier, isFirstDeviceLogin, step]);

  useEffect(() => {
    if (step !== "verify") {
      setShowRecoveryOptions(false);
      return;
    }
    const delay = preferredMethod === "password" ? 5000 : OTP_HELP_DELAY_MS;
    const timer = setTimeout(() => setShowRecoveryOptions(true), delay);
    return () => clearTimeout(timer);
  }, [step, preferredMethod]);

  useEffect(() => {
    if (step !== "verify") return undefined;
    const timer = setInterval(() => {
      setClockMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (loading) return;
    if (step === "verify") otpInputRef.current?.focus();
    if (step === "password") {
      if (identifier.trim()) passwordInputRef.current?.focus();
      else identifierInputRef.current?.focus();
    }
    if (step === "password-setup") newPasswordInputRef.current?.focus();
    if (step === "request") identifierInputRef.current?.focus();
  }, [step, loading]);

  const verificationSecondsLeft = useMemo(() => {
    if (step !== "verify" || !otpExpiresAt) return 0;
    return Math.max(0, Math.ceil((otpExpiresAt - clockMs) / 1000));
  }, [clockMs, otpExpiresAt, step]);

  const resendSecondsLeft = useMemo(() => {
    if (step !== "verify" || !otpRequestedAt) return 0;
    return Math.max(0, Math.ceil((otpRequestedAt + OTP_RESEND_COOLDOWN_MS - clockMs) / 1000));
  }, [clockMs, otpRequestedAt, step]);

  const canResendOtp = resendSecondsLeft <= 0;

  const stepMeta = useMemo(() => {
    if (step === "request") {
      return {
        title: "Sign in to your student portal",
        subtitle: "Use your student details and continue with OTP or password."
      };
    }
    if (step === "verify") {
      return {
        title: isPasswordResetFlow ? "Verify to reset password" : "Verify your account",
        subtitle: isPasswordResetFlow
          ? "Enter the one-time code sent to your selected channel to reset password."
          : "Enter the one-time code sent to your selected channel."
      };
    }
    if (step === "password-setup") {
      return {
        title: isPasswordResetFlow ? "Reset your password" : "Create a new password",
        subtitle: isPasswordResetFlow
          ? "Set a new secure password to regain access."
          : "Set a secure password for faster future sign-ins."
      };
    }
    return {
      title: "Sign in to your student portal",
      subtitle: "Use the password you created for this account."
    };
  }, [isPasswordResetFlow, step]);

  const submitLabel = useMemo(() => {
    if (loading) return "Processing...";
    if (step === "request") {
      return "Continue";
    }
    if (step === "verify") return "Verify and continue";
    if (step === "password-setup") {
      return isPasswordResetFlow ? "Reset password and continue" : "Set password and continue";
    }
    return "Sign in";
  }, [isPasswordResetFlow, loading, step]);

  const isSubmitDisabled = useMemo(() => {
    if (loading) return true;
    if (!identifier.trim()) return true;
    if (step === "verify" && otpCode.trim().length !== OTP_LENGTH) return true;
    if (step === "password" && !password.trim()) return true;
    if (step === "password-setup") {
      if (!newPassword.trim() || !confirmPassword.trim()) return true;
      if (newPassword.length < PASSWORD_MIN_LENGTH) return true;
      if (newPassword !== confirmPassword) return true;
    }
    return false;
  }, [confirmPassword, identifier, loading, newPassword, otpCode, password, step]);

  const completeLogin = (session, method = "otp") => {
    const user = session.user || session.data || session;
    login(session);
    try {
      if (user?.collegeId) localStorage.setItem("howfar_college", user.collegeId);
      if (identifier.trim()) {
        localStorage.setItem(LAST_IDENTIFIER_KEY, identifier.trim());
        localStorage.setItem(DEVICE_LOGIN_KEY, "1");
        setIsFirstDeviceLogin(false);
        setIdentifierSuggestions(pushIdentifierHistory(identifier));
      }
    } catch {
      // ignore
    }
    savePrefs(identifier, {
      method,
      channel: method === "otp" ? activeOtpChannel : preferredChannel
    });
    const resolvedRole = user?.activeRole || user?.mainRole || user?.userType;
    const dest =
      roleDefaultRoutes[resolvedRole] ||
      (user?.userType === "student" ? "/student-dashboard" : "/");
    navigate(dest, { replace: true });
  };

  const requestOtp = async (channelOverride, options = {}) => {
    const { purpose = OTP_PURPOSE_LOGIN } = options;
    const resolvedPurpose =
      purpose === OTP_PURPOSE_PASSWORD_RESET ? OTP_PURPOSE_PASSWORD_RESET : OTP_PURPOSE_LOGIN;
    const selectedChannel = channelOverride || preferredChannel || DEFAULT_PREF.channel;
    setOtpPurpose(resolvedPurpose);
    setStep("verify");
    setShowRecoveryOptions(false);
    setOtpHint(`Sending OTP via ${selectedChannel.toUpperCase()}...`);
    setErr("");
    setDevOtpCode("");
    setOtpCode("");

    const response = await api.post("/auth/student/request-otp", {
      identifier: identifier.trim(),
      channel: selectedChannel,
      purpose: resolvedPurpose
    });

    const resolvedChannel = (response.channel || selectedChannel || "sms").toLowerCase();
    setPreferredChannel(resolvedChannel);
    setActiveOtpChannel(resolvedChannel);
    setChallengeId(response.challengeId || "");
    setOtpHint(`${response.channel || resolvedChannel} to ${response.destination || "your destination"}`);
    setDevOtpCode(response.devOtpCode || "");
    setOtpRequestedAt(Date.now());
    setClockMs(Date.now());
    setOtpExpiresAt(
      response.expiresAt ? new Date(response.expiresAt).getTime() : Date.now() + 10 * 60 * 1000
    );
  };

  const verifyOtp = async () => {
    if (!challengeId) {
      throw new Error("OTP request not ready yet. Please resend OTP.");
    }
    if (otpCode.trim().length !== OTP_LENGTH) {
      throw new Error(`Enter the full ${OTP_LENGTH}-digit OTP code.`);
    }
    if (verificationSecondsLeft === 0) {
      throw new Error("OTP expired. Request a new code.");
    }
    const session = await api.post("/auth/student/verify-otp", {
      challengeId,
      otp: otpCode,
      purpose: otpPurpose
    });
    if (session.requiresPasswordSetup) {
      setSetupToken(session.setupToken || "");
      setStep("password-setup");
      return;
    }
    setOtpPurpose(OTP_PURPOSE_LOGIN);
    completeLogin(session, "otp");
  };

  const setPasswordFromOtp = async () => {
    if (newPassword !== confirmPassword) {
      throw new Error("Passwords do not match");
    }
    if (newPassword.length < PASSWORD_MIN_LENGTH) {
      throw new Error(`Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
    }
    const session = await api.post("/auth/student/set-password", {
      setupToken,
      newPassword
    });
    setOtpPurpose(OTP_PURPOSE_LOGIN);
    completeLogin(session, "otp");
  };

  const loginWithPassword = async () => {
    const session = await loginStudent({
      identifier: identifier.trim(),
      password
    });
    completeLogin(session, "password");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setLogoutNotice("");

    if (!identifier.trim()) {
      setErr("Identifier is required.");
      return;
    }

    if (step === "password" || step === "request") {
      const identifierFormatError = validateStudentIdentifierFormat(identifier);
      if (identifierFormatError) {
        setErr(identifierFormatError);
        return;
      }
    }

    if (step === "password" && !password.trim()) {
      setErr("Password is required.");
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
      const rawMessage = error?.message || "Failed to login";
      const normalized = String(rawMessage).toLowerCase();

      if (normalized.includes("password setup required")) {
        setForceOtpSetup(true);
        setOtpFallbackEnabled(true);
        try {
          await requestOtp(undefined, { purpose: OTP_PURPOSE_LOGIN });
          setErr("First-time sign in requires OTP verification. Enter the code sent to you.");
          return;
        } catch (otpError) {
          setErr(getFriendlyErrorMessage(otpError?.message || rawMessage));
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
      setErr(getFriendlyErrorMessage(rawMessage));
    } finally {
      setLoading(false);
    }
  };

  const requestOtpWithChannel = async (channel) => {
    setLoading(true);
    setErr("");
    try {
      if (!canResendOtp) {
        setErr(`Please wait ${resendSecondsLeft}s before requesting another OTP.`);
        return;
      }
      await requestOtp(channel, { purpose: otpPurpose });
    } catch (error) {
      setErr(getFriendlyErrorMessage(error.message || "Failed to request OTP"));
    } finally {
      setLoading(false);
    }
  };

  const handleIdentifierChange = (event) => {
    setIdentifier(event.target.value);
    setErr("");
    if (step !== "password-setup") {
      setStep("password");
    }
    setPassword("");
    setOtpCode("");
    setChallengeId("");
    setSetupToken("");
    setOtpPurpose(OTP_PURPOSE_LOGIN);
    setNewPassword("");
    setConfirmPassword("");
    setOtpHint("");
    setDevOtpCode("");
    setOtpFallbackEnabled(false);
    setForceOtpSetup(false);
    setHasPasswordFailure(false);
    setOtpExpiresAt(0);
    setOtpRequestedAt(0);
  };

  const handleGoBack = () => {
    setErr("");
    if (step === "password-setup") {
      setStep("verify");
      return;
    }
    if (step === "verify" || step === "password") {
      setStep("password");
      return;
    }
    setStep("password");
  };

  const startOtpFallback = async () => {
    setLoading(true);
    setErr("");
    try {
      const identifierFormatError = validateStudentIdentifierFormat(identifier);
      if (identifierFormatError) {
        setErr(identifierFormatError);
        return;
      }
      await requestOtp(preferredChannel, { purpose: OTP_PURPOSE_LOGIN });
    } catch (error) {
      setErr(getFriendlyErrorMessage(error?.message || "Failed to request OTP"));
    } finally {
      setLoading(false);
    }
  };

  const startForgotPasswordReset = async () => {
    const identifierFormatError = validateStudentIdentifierFormat(identifier);
    if (identifierFormatError) {
      setErr(identifierFormatError);
      return;
    }
    setLoading(true);
    setErr("");
    try {
      await requestOtp(preferredChannel, { purpose: OTP_PURPOSE_PASSWORD_RESET });
    } catch (error) {
      setErr(getFriendlyErrorMessage(error?.message || "Failed to start password reset"));
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const primaryOtpChannel =
    (activeOtpChannel || preferredChannel || DEFAULT_PREF.channel).toLowerCase() === "email"
      ? "email"
      : "sms";
  const secondaryOtpChannel = primaryOtpChannel === "email" ? "sms" : "email";
  const primaryOtpChannelLabel = primaryOtpChannel === "email" ? "Email" : "SMS";
  const secondaryOtpChannelLabel = secondaryOtpChannel === "email" ? "Email" : "SMS";

  return (
    <main className="login-main">
      <Helmet><title>Student Login | Howfar</title></Helmet>

      <div className="login-items">
        <section className="login-welcome">
          {COLLEGE.name && (
            <div className="login-college">
              {COLLEGE.logo && <img src={COLLEGE.logo} alt="" />}
              <span>
                <strong>{COLLEGE.name}</strong>
                <small>Student portal</small>
              </span>
            </div>
          )}
          <div className="brand">
            <h1>H<img src="/howfar/howfar-mark.png" alt="o" />wfar</h1>
            <h5>Your college in your pocket.</h5>
          </div>
          <div className="login-trust-row">
            <span>Fast OTP sign-in</span>
            <span>Password-first security</span>
          </div>
        </section>

        <section className="login-card">
          <header className="login-card-head">
            <h3>{stepMeta.title}</h3>
            <p>{stepMeta.subtitle}</p>
          </header>

          {logoutNotice && <p className="login-notice">{logoutNotice}</p>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="input-div index-number">
              <label htmlFor="index-number">Index Number / Application Number</label>
              <input
                ref={identifierInputRef}
                type="text"
                name="index-number"
                id="index-number"
                value={identifier}
                onChange={handleIdentifierChange}
                required
                placeholder="FSCE/PRI/21/0048 or 1815611"
                className="input"
                list="howfar-identifier-history"
                autoComplete="username"
              />
              <datalist id="howfar-identifier-history">
                {identifierSuggestions.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            {step === "verify" && (
              <div className="input-div password">
                <label htmlFor="otp-code">OTP Code</label>
                <input
                  ref={otpInputRef}
                  type="text"
                  id="otp-code"
                  value={otpCode}
                  onChange={(event) =>
                    setOtpCode(event.target.value.replace(/[^0-9]/g, "").slice(0, OTP_LENGTH))
                  }
                  className="input"
                  placeholder="Enter 6-digit code"
                  maxLength={OTP_LENGTH}
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
                <div className="otp-meta-row">
                  <p className="otp-hint">
                    {otpHint ? `Sent via ${otpHint}` : "Waiting to send OTP..."}
                  </p>
                  {verificationSecondsLeft > 0 && (
                    <p className="otp-expiry">Expires in {formatSecondsLabel(verificationSecondsLeft)}</p>
                  )}
                </div>
              </div>
            )}

            {step === "password" && (
              <div className="input-div password">
                <label htmlFor="password">Password</label>
                <div className="login-password-field">
                  <input
                    ref={passwordInputRef}
                    type={showPassword.login ? "text" : "password"}
                    name="password"
                    id="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    placeholder="Enter your password"
                    className="input"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-password-toggle"
                    aria-label={showPassword.login ? "Hide password" : "Show password"}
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
                  <div className="login-password-field">
                    <input
                      ref={newPasswordInputRef}
                      type={showPassword.new ? "text" : "password"}
                      id="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      className="input"
                      required
                      placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      aria-label={showPassword.new ? "Hide new password" : "Show new password"}
                      onClick={() => togglePasswordVisibility("new")}
                    >
                      {showPassword.new ? <MdVisibilityOff /> : <MdVisibility />}
                    </button>
                  </div>
                </div>
                <div className="input-div password">
                  <label htmlFor="confirm-password">Confirm Password</label>
                  <div className="login-password-field">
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
                      className="login-password-toggle"
                      aria-label={showPassword.confirm ? "Hide confirm password" : "Show confirm password"}
                      onClick={() => togglePasswordVisibility("confirm")}
                    >
                      {showPassword.confirm ? <MdVisibilityOff /> : <MdVisibility />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {err && (
              <p className="login-error" role="alert">
                {err}
              </p>
            )}

            {devOtpCode && (
              <p className="login-dev-note">
                Dev OTP: <strong>{devOtpCode}</strong>
              </p>
            )}

            <div className="login-cta-row">
              {(step === "verify" || step === "password-setup") && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={handleGoBack}
                  disabled={loading}
                >
                  Back
                </button>
              )}
              <button disabled={isSubmitDisabled} type="submit" className="primary-btn">
                {submitLabel}
              </button>
            </div>

            <div className="login-problem text-muted">
              {step === "verify" && !showRecoveryOptions && (
                <p className="help-caption">Didn&apos;t get the code? Recovery options will show shortly.</p>
              )}

              {step === "verify" && showRecoveryOptions && (
                <div className="login-help-actions">
                  <button
                    type="button"
                    className="inline-link-btn"
                    disabled={!canResendOtp || loading}
                    onClick={() => requestOtpWithChannel(primaryOtpChannel)}
                  >
                    Resend OTP to {primaryOtpChannelLabel}
                    {!canResendOtp ? ` (${resendSecondsLeft}s)` : ""}
                  </button>
                  <button
                    type="button"
                    className="inline-link-btn"
                    disabled={!canResendOtp || loading}
                    onClick={() => requestOtpWithChannel(secondaryOtpChannel)}
                  >
                    Send OTP to {secondaryOtpChannelLabel} instead
                    {!canResendOtp ? ` (${resendSecondsLeft}s)` : ""}
                  </button>
                  <button
                    type="button"
                    className="inline-link-btn"
                    onClick={() => {
                      setPreferredMethod("password");
                      setStep("password");
                      setOtpPurpose(OTP_PURPOSE_LOGIN);
                    }}
                  >
                    {isPasswordResetFlow ? "Back to sign in" : "Use password instead"}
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

              {/* {step === "request" && (
                <div className="login-help-actions">
                  <button
                    type="button"
                    className="inline-link-btn"
                    onClick={() => setPreferredMethod("password")}
                  >
                    I prefer password login
                  </button>
                </div>
              )} */}
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
