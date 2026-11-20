import { Helmet } from 'react-helmet';

export default function AuthScreen({ loginForm, setLoginForm, authError, authLoading, onLogin }) {
  return (
    <div className="auth-screen">
      <Helmet>
        <title>Godview Login</title>
      </Helmet>
      <div className="auth-card">
        <h1>Godview Access</h1>
        <p>Sign in with your admin credentials to view analytics.</p>
        <label>
          College ID
          <input
            value={loginForm.collegeId}
            onChange={(event) => setLoginForm((prev) => ({ ...prev, collegeId: event.target.value }))}
            placeholder="e.g. foso"
          />
        </label>
        <label>
          Email
          <input
            value={loginForm.email}
            onChange={(event) => setLoginForm((prev) => ({ ...prev, email: event.target.value }))}
            placeholder="admin@college.edu"
            type="email"
          />
        </label>
        <label>
          Password
          <input
            value={loginForm.password}
            onChange={(event) => setLoginForm((prev) => ({ ...prev, password: event.target.value }))}
            placeholder="********"
            type="password"
          />
        </label>
        {authError ? <div className="alert">{authError}</div> : null}
        <button className="ghost" onClick={onLogin} disabled={authLoading}>
          {authLoading ? 'Signing in...' : 'Sign in'}
        </button>
      </div>
    </div>
  );
}
