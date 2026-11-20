import { canUseLekcha, isLecturer, useAuth } from "../lib/auth";
import { openApp } from "../../../shared/apps";
import AppSwitcher from "../components/AppSwitcher";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
  const lecturer = isLecturer(user);

  return (
    <div className="shell">
      <header className="topbar">
        <strong>Lekcha</strong>
        <span className="muted">{name}</span>
        <nav>
          <AppSwitcher />
          <button type="button" className="link" onClick={logout}>Sign out</button>
        </nav>
      </header>

      <main className="content">
        {canUseLekcha(user) ? (
          <>
            <h1>My courses</h1>
            <section className="empty">
              <h2>No courses yet</h2>
              <p className="muted">
                {lecturer
                  ? "Courses you are assigned to teach in Adboard will appear here."
                  : "Courses you register for in Howfar will appear here."}
              </p>
            </section>
          </>
        ) : (
          <section className="empty">
            <h2>Lekcha is for students and lecturers</h2>
            <p className="muted">Your account doesn’t teach any courses. Your office tools are in Adboard.</p>
            <button type="button" className="button" onClick={() => openApp("lekcha", "adboard")}>Open Adboard</button>
          </section>
        )}
      </main>
    </div>
  );
}
