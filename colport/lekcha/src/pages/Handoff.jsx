import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { readHandoffFragment } from "../../../shared/apps";

const APP = "lekcha";

/**
 * Landing page for people arriving from the college website or another
 * Colport app. The website sends a one-time code in the URL fragment (never
 * sent to a server), which is exchanged for a session; an app switch has
 * already carried the session over and may name a page to open (`next`).
 */
export default function Handoff() {
  const { user: currentUser, login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    // StrictMode runs effects twice in development; a code only works once.
    if (started.current) return;
    started.current = true;

    const { code, next } = readHandoffFragment();
    if (!code) {
      if (currentUser) navigate(next || "/", { replace: true });
      else setError("This sign-in link is incomplete. Please sign in again.");
      return;
    }

    api
      .post("/auth/handoff/exchange", { code, app: APP }, { retry: false })
      .then((session) => {
        login(session);
        navigate("/", { replace: true });
      })
      .catch((err) => setError(err.status ? err.message : "We couldn’t reach Lekcha just now. Please try again."));
    // Runs once on arrival; a later sign-in or sign-out must not re-run it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [login, navigate]);

  return (
    <main className="center">
      <div className="card" role="status" aria-live="polite">
        {error ? (
          <>
            <h1>Sign-in didn’t complete</h1>
            <p className="muted">{error}</p>
            <Link className="button" to="/login">Sign in here instead</Link>
          </>
        ) : (
          <>
            <span className="spinner" aria-hidden="true" />
            <h1>Signing you in…</h1>
            <p className="muted">Opening your courses.</p>
          </>
        )}
      </div>
    </main>
  );
}
