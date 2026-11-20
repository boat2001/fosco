import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

const AUDIENCES = {
  student: { label: "Student", path: "/auth/student/login", hint: "Index number or email", setup: "/howfar/login" },
  staff: { label: "Lecturer", path: "/auth/admin/login", hint: "Staff email", setup: "/adboard/login" }
};

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [audience, setAudience] = useState("student");
  const [identifier, setIdentifier] = useState(params.get("identifier") || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const current = AUDIENCES[audience];

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      login(await api.post(current.path, { identifier, password }, { retry: false }));
      navigate("/", { replace: true });
    } catch (err) {
      // First sign-in and OTP recovery live in Howfar and Adboard for now.
      const setup = err.payload?.requiresPasswordSetup || err.payload?.otpRecoveryAllowed;
      setError({ message: err.status ? err.message : "We couldn’t reach Lekcha just now. Please try again.", setup });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="center">
      <form className="card" onSubmit={submit}>
        <img className="card__crest" src={`${import.meta.env.BASE_URL}fosco.png`} alt="" />
        <h1>Lekcha</h1>
        <p className="muted">Courses and lectures at {import.meta.env.VITE_COLLEGE_NAME || "your college"}</p>

        <div className="tabs" role="tablist">
          {Object.entries(AUDIENCES).map(([key, item]) => (
            <button key={key} type="button" role="tab" aria-selected={audience === key} onClick={() => setAudience(key)}>
              {item.label}
            </button>
          ))}
        </div>

        <label>
          {current.hint}
          <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>

        {error && (
          <p className="error" role="alert">
            {error.message}{" "}
            {error.setup && <a href={`${current.setup}?identifier=${encodeURIComponent(identifier)}`}>Continue there</a>}
          </p>
        )}

        <button className="button" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
