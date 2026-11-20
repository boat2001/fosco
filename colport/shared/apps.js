// Moving between Colport's apps without signing in again.
//
// Howfar, Adboard and Lekcha share one origin and one kind of Colport session,
// so switching copies the current session into the target app's storage and
// opens that app's /handoff page, which lands on its home (or on `next`).
// Every app holds the same server session, so signing out of one revokes it
// for all of them; signOutEverywhere() also clears what the others stored.
//
// Plain JavaScript on purpose: each app imports this with its own React.

export const APPS = {
  howfar: { name: "Howfar", path: "/howfar/", about: "Fees, registration, results" },
  lekcha: { name: "Lekcha", path: "/lekcha/", about: "Courses and lectures" },
  adboard: { name: "Adboard", path: "/adboard/", about: "Office work" }
};

export const WEBSITE = { name: "College website", path: "/", about: "News and admissions" };

const SESSION_KEYS = ["tokens", "user", "college"];

export const isLecturer = (user) => {
  const staffType = String(user?.staffType || "").toLowerCase();
  return Boolean(user?.isLecturer || staffType === "lecturer" || staffType === "dual");
};

/** The apps this person can open, in menu order. */
export const appsFor = (user) => {
  if (user?.userType === "student") return ["howfar", "lekcha"];
  if (user?.userType === "admin") return isLecturer(user) ? ["adboard", "lekcha"] : ["adboard"];
  return [];
};

/** A same-app path, never a link to another site. */
export const safeNext = (value) =>
  typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : null;

/** Leave `from` for `to`, carrying the signed-in session; `next` is a path inside `to`. */
export const openApp = (from, to, next) => {
  try {
    SESSION_KEYS.forEach((key) => {
      const value = localStorage.getItem(`${from}_${key}`);
      if (value === null) localStorage.removeItem(`${to}_${key}`);
      else localStorage.setItem(`${to}_${key}`, value);
    });
  } catch {
    // Storage blocked: the target app will ask the person to sign in.
  }
  const target = safeNext(next);
  window.location.assign(`${APPS[to].path}handoff${target ? `#next=${encodeURIComponent(target)}` : ""}`);
};

/** Reads the handoff fragment: a website sign-in `code`, or a `next` path from a switch. */
export const readHandoffFragment = () => {
  const params = new URLSearchParams(window.location.hash.slice(1));
  window.history.replaceState(null, "", window.location.pathname);
  return { code: params.get("code"), next: safeNext(params.get("next")) };
};

// When an app's session can't be renewed, its API client says so and the app
// drops its signed-in user, so its routes go back to sign-in rather than
// showing cached pages whose requests all fail.
const SESSION_ENDED = "colport:session-ended";

export const endSession = () => window.dispatchEvent(new Event(SESSION_ENDED));

/** Runs `handler` when this app's session ends; returns the unsubscribe. */
export const onSessionEnded = (handler) => {
  window.addEventListener(SESSION_ENDED, handler);
  return () => window.removeEventListener(SESSION_ENDED, handler);
};

export const signOutEverywhere = () => {
  try {
    Object.keys(localStorage)
      .filter((key) =>
        Object.keys(APPS).some(
          (app) => SESSION_KEYS.some((k) => key === `${app}_${k}`) || key.startsWith(`${app}_cache_`)
        )
      )
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore storage errors
  }
};
