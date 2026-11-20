# College Website Sign-in and Branding

A college's own website can sign people in and send them straight into Howfar
(students) or Adboard (lecturers and administrators). Each app also takes on
the college's colours and crest.

## Sign-in handoff

1. The website posts `POST /api/auth/portal/login` with
   `{ audience: "student" | "staff", identifier, password, collegeId }`.
   The password is checked exactly as on the apps' own sign-in screens.
   Students go to Howfar and staff to Adboard. To send either to Lekcha
   instead, add `app: "lekcha"`; any other `app` value is refused.
2. On success the API returns `{ handoffCode, app, expiresAt }`, **not tokens**.
   The code is single-use, valid for `HANDOFF_TTL_SECONDS` (default 60), and
   only its SHA-256 hash is stored (as a `Notification` row of type
   `auth_handoff`, kept off users' notification streams).
3. The website redirects to `<app>/handoff#code=<handoffCode>`. The code is in
   the URL fragment, which browsers never send to a server.
4. The app's `/handoff` page posts `POST /api/auth/handoff/exchange` with
   `{ code, app }`, removes the fragment from the address bar, stores the
   session and opens the user's dashboard.

The exchange refuses a code that is wrong, expired, already used (claimed
atomically by flipping `read`), or presented to the other app.

Failures on step 1 keep the API's existing flags, so the website can point the
way:

- `requiresPasswordSetup` → first sign-in: link to the app's sign-in page to
  activate with a one-time code.
- `otpRecoveryAllowed` → repeated wrong passwords: link to OTP recovery.

The apps' sign-in pages accept `?identifier=` so those links arrive pre-filled.

CORS: add the website's origin to `CORS_ORIGINS`.

## Branding

Stylesheets use a `--brand-25 … --brand-800` scale instead of fixed blues.
`src/lib/theme.js` builds that scale from one colour and applies it:

- before sign-in: the last college's colour on this device, else `VITE_BRAND_COLOR`;
- after sign-in: the college record's `primaryColor`.

Without either, the apps keep Colport's own blue. The sign-in screens show the
college crest and name from `VITE_COLLEGE_NAME` and `VITE_COLLEGE_LOGO`.

## Running with the Foso College website

From the repository root, use npm install, npm run db:generate, and npm run dev.
Set database connections and secrets in server/.env, following the root README.
The frontend listens on 5173 and the combined backend on 4000.

| Part | Shared path |
|---|---|
| College website | / |
| Howfar | /howfar/ |
| Adboard | /adboard/ |
| Lekcha | /lekcha/ |
| Colport API | /api/colport/api |

The website defaults to these paths and signs in via
/api/colport/api/auth/portal/login. The handoff redirects to
/howfar/handoff or /adboard/handoff, preserving the one-time-code protocol.
There are no separate portal or Colport API listeners.
