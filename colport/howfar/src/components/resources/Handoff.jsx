import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext";
import { api } from "../../lib/api";
import { roleDefaultRoutes } from "../../lib/Utils";
import { readHandoffFragment } from "../../../../shared/apps";
import "./Handoff.css";

const APP = "howfar";

const homeFor = (user) => {
  const role = user?.activeRole || user?.mainRole || user?.userType;
  return roleDefaultRoutes[role] || "/student-dashboard";
};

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
      if (currentUser) navigate(next || homeFor(currentUser), { replace: true });
      else setError("This sign-in link is incomplete. Please sign in again.");
      return;
    }

    api
      .post("/auth/handoff/exchange", { code, app: APP }, { retry: false })
      .then((session) => {
        const user = session.user || session;
        login(session);
        try {
          if (user?.collegeId) localStorage.setItem("howfar_college", user.collegeId);
        } catch {
          // ignore storage errors
        }
        navigate(homeFor(user), { replace: true });
      })
      .catch((err) =>
        setError(
          // A network failure has no HTTP status; the API's own messages are already readable.
          err.status ? err.message : "We couldn’t reach the portal just now. Please try again in a moment."
        )
      );
    // Runs once on arrival; a later sign-in or sign-out must not re-run it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [login, navigate]);

  return (
    <main className="handoff">
      <div className="handoff__card" role="status" aria-live="polite">
        {error ? (
          <>
            <h1>Sign-in didn’t complete</h1>
            <p>{error}</p>
            <Link className="handoff__button" to="/login">Sign in here instead</Link>
          </>
        ) : (
          <>
            <span className="handoff__spinner" aria-hidden="true" />
            <h1>Signing you in…</h1>
            <p>Opening your student portal.</p>
          </>
        )}
      </div>
    </main>
  );
}
