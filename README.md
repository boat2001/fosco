# FOSCO — Foso College of Education

A React + Express rebuild of [fosco.edu.gh](https://fosco.edu.gh), replacing the previous
WordPress stack (Unicoach theme, Elementor, LearnPress, WooCommerce, Revolution Slider).

All content, photography and page copy is the College's own, recovered from the site itself.

## Public page translation

The college and library public layouts offer English, French, Spanish, Portuguese,
Simplified Chinese, German and Russian. Choosing a language loads Google's
Website Translator on the current page instead of redirecting through Google's
website proxy (which returns 403 for this deployment). It also works in local
previews with an internet connection. English restores the original page.
Google's translation cookie remembers the active language. Internal navigation
reloads translated pages to avoid React reconciling text modified by Google.
The widget lives outside the React root and is loaded only when requested or
when restoring an active translation. A blocked script or timeout displays an
error and leaves the original page available. No API key is required.
Translations are automatic and may be imperfect. Public page text is sent to
Google when translation is enabled. Portal, admin, API, Colport and concern form
routes do not offer translation. The server CSP permits the specific Google
script, style, image, frame and API origins used by the widget.

Translation checks: `node --test client/src/translation.test.js` runs the unit
regressions. `npm run check:translation` starts a local preview and verifies real
Google translations in all six languages, language switching, navigation,
returning to English, staff interactions, and blocked-service recovery. It needs
internet access and a Playwright browser (`npx playwright install chromium` on
Linux/macOS; installed Edge is used on Windows). Set `TRANSLATION_BASE_URL` to
test an existing local or deployed instance instead. The selector waits for
Google's language options and translated page content before reporting success.

## Stack

| Layer | Choice |
|---|---|
| Front-end | React 18 + Vite, plain CSS (no UI framework) |
| Routing | react-router-dom |
| Back-end | Express 4, one persistent Node process for website and Colport |
| Database | Postgres via `pg` (website) and Prisma (Colport) |
| Uploads | Vercel Blob (local folder in development) |
| Auth | Website cookie sessions; Colport access/refresh tokens; bcrypt hashes |
| Assets | 175 original images served locally, immutable-cached |
| Type | Public Sans, Red Hat Display, Rajdhani — the original theme's families, self-hosted |

## Unified frontend and backend

FOSCO's software is three apps: the website, Howfar and Adboard. They
run as one frontend deployment and one long-running Node backend. Their source
modules stay separate to preserve each app's routing and styling. Godview
(internal analytics) and the archived mobile/desktop apps are not part of this
deployment.

| URL | Application | Used by |
|---|---|---|
| / | College website | The public, applicants |
| /howfar/ | Howfar, the student portal: admission, fees, registration, results | Students |
| /adboard/ | Adboard, the staff dashboard: office roles (accounts, finance, registry…) and Lectures for lecturers | Administrators, staff, officers, lecturers |

The two Colport apps are one signed-in experience: students use Howfar, and
staff (lecturers included) use Adboard. Each header has an apps menu that opens
the other app or the website already signed in. The apps share one origin and one Colport session, so
[colport/shared/apps.js](colport/shared/apps.js) copies the session into the
target app and opens its `/handoff` page. Signing out of any app signs out of
all of them. To link to a page inside another app, call
`openApp(currentApp, targetApp, "/some/path")`.
| /api/* | Website API |
| /api/colport/api/* | Colport API |
| /socket.io/* | Colport realtime connections |

Run these commands from the repository root:

```bash
npm install
cp server/.env.example server/.env
# Set DATABASE_URL, JWT_SECRET, JWT_ACCESS_SECRET and JWT_REFRESH_SECRET.
npm run db:generate
npm run db:migrate       # explicitly applies Colport migrations to the configured database
npm run seed            # website schema/content
# npm run seed:notices   # optional: refresh the 10 "Sample:" notices on the noticeboard
# npm run seed:colport   # optional: review its demo data before using it
npm run dev
```

Development has two listeners: frontend on 5173 and backend on 4000. Open
http://localhost:5173 for all three applications. The frontend forwards API,
upload and Socket.IO traffic to the backend. No separate Colport, Howfar
or Adboard processes are required. The backend starts Colport's scheduler and
Socket.IO on its own HTTP server.

```bash
npm run build             # all frontend bundles in client/dist
npm run check:integration # routing, auth boundaries, raw webhook body, realtime
npm start                 # one backend serves APIs and every built frontend on 4000
```

For separate frontend/backend hosts, serve client/dist as one static deployment
and proxy /api, /uploads and /socket.io (including websocket upgrades) to the
backend. Route /howfar/* to /howfar/index.html, /adboard/* to
/adboard/index.html, and other non-file frontend paths to /index.html.
Old /lekcha/ links redirect to /portal.

Both backend modules read server/.env; platform environment variables take
priority. Colport uses DATABASE_URL by default, with its existing separate
Postgres schemas. Set COLPORT_DATABASE_URL to retain an existing Colport
database without migrating its data. The database commands respect this override.
No live database migrations or seeds are run by the frontend build.

In production, set NODE_ENV=production, strong independent JWT secrets,
CORS_ORIGINS to the public frontend origin, and APP_BASE_URL,
HOWFAR_CONTINUING_URL and HOWFAR_ADMISSION_BASE_URL to
https://your-domain/howfar. Configure Paystack and live OTP providers using
colport/backend/.env.example. The Paystack webhook moves to
/api/colport/api/payments/webhook. Existing provider configurations must be
updated when switching deployments. Portal sessions are stored under separate
Howfar and Adboard keys; users sign in again after moving to the shared origin.

Use a persistent Node host for the complete backend: Colport needs websockets
and background scheduling. The retained Vercel configuration can serve the
frontend and HTTP API, but its serverless function does not run those persistent
features. For website uploads on ephemeral hosting, configure BLOB_READ_WRITE_TOKEN.

## Layout

```
client/          React app
  public/media/  175 original site images (committed)
  public/uploads/ staff-uploaded images (gitignored, created at runtime)
  src/
    data/site.js     navigation, contact details, curated homepage content
    styles/          tokens → base → layout → components → chrome → pages
    components/      Header, Footer, Blocks, Icons, shared UI
    pages/           Home, Portal, Notices, ContentPage, News, Article, Gallery, Events, Contact, Admin
server/
  src/db.js        schema + JSON column hydration
  src/seed.js      loads .scrape/content into Postgres
  src/routes/      content.js (public), admin.js (authenticated)
scripts/         content recovery pipeline (see below)
```

## Content model

Two kinds of content, deliberately separated:

- **Pages** (`/about-us`, `/science-department`, …) are stored as extracted *blocks* —
  `heading`, `sectionHeading`, `richText`, `image`, `infoBox`, `button`, `divider`,
  `accordion`, and `people` — and rendered by `ContentPage` via `components/Blocks.jsx`.
  The 37 content pages are committed in `client/src/data/pages.json` and loaded as a
  separate bundle, so static hosting can render them without a running API. This
  includes all eight linked policies and the restored staff directories. Counselling
  and the handbook page provide contact routes and student resources where the old
  site did not publish substantive content or a handbook download.
- **News, events and gallery** are first-class tables with a full admin UI, because
  they change regularly.
- **Notices** are the daily layer, and the reason the site is worth opening more than
  once. Each row carries its category, the office that posted it, who it is for, an
  optional deadline (which drives a countdown) and an optional expiry (after which it
  drops off the portal feed but stays in the archive at `/notices`).

## The portal

The college turns away more applicants than it can admit, so the site's job is not
recruitment — it is being useful to the students, lecturers and administrators who are
already here. `/portal` is that surface (the old `/today` URL redirects to it). It is a
standalone screen — no site header or banner, just a back button:

- **Sign in**, with a Students / Lecturers / Administrators / Website switch. The last
  role chosen is remembered in `localStorage` and becomes that browser's default.
  Students sign in to **Howfar** and staff to **Adboard** — the Colport apps in
  `colport/` — against the Colport API, which returns a one-time code; the portal
  redirects to the app with it and the app exchanges it for a session (no tokens pass
  through this site). First sign-in and forgotten passwords go to the app's own
  one-time-code screen, pre-filled. Website editors sign in against this site's admin
  accounts and land in `/admin`. See `colport/docs/college_website_signin.md` for the sign-in protocol and shared paths.
- **Quick links** beside the form: icon tiles grouped into Academics, Student life and
  Updates & staff. On phones they fold into one expandable row under the form.
- **What's happening at FOSCO**, in its own section below: notices, deadlines and events,
  and recent news, from a single API call (`GET /api/today`) because it is usually
  opened on mobile data.

The feed needs no account. "New since your last visit" is computed from a timestamp in
`localStorage`, so a returning reader sees what changed.

Notices come from several offices rather than one webmaster. `npm run seed` creates a
poster account for each — `registry`, `academic`, `finance`, `src` and `sports`, each
with the password `fosco-<username>` — and any signed-in user can post, but only the
author (or an `admin`) can edit or delete afterwards. **Change these passwords before
deploying.**

The composer in `/admin` is deliberately one always-open form: if posting a notice
takes more than a few seconds on a phone, nobody posts, and a stale noticeboard is
worse than none.

The homepage is hand-built (`pages/Home.jsx`) from curated copy in `data/site.js`
rather than generic blocks, so its layout is deliberate rather than a stack of divs.

## Admin

`/admin` — sign in to post notices, create, edit, unpublish and delete news and events,
upload images, and read contact-form enquiries. It opens on the Notices tab, which is
the one people use daily.

- Login is rate-limited to 10 attempts per 15 minutes.
- A notice can only be edited or deleted by the account that posted it, or by an `admin`.
- Categories and audiences are validated against a whitelist on the server.
- Uploads are capped at 8 MB and restricted to JPEG/PNG/WebP/GIF.
- Unpublished items return 404 from the public API.

## Content recovery pipeline

The live site sits behind a Cloudflare interactive challenge, so content was recovered
from the Internet Archive's February 2026 snapshot. These scripts are re-runnable and
idempotent; `.scrape/` is gitignored.

```bash
npm run scrape:pages    # 33 real pages (menu structure, not the ~2,000 demo URLs)
npm run scrape:images   # 175 images, falling back to the largest archived variant
npm run scrape:news     # 8 news posts, bodies and galleries
npm run fonts           # self-hosts Public Sans / Red Hat Display / Rajdhani
npm run extract         # parses Elementor HTML into blocks + the curated gallery
npm run recover:pages   # extracts all page widgets and updates committed page/news/gallery snapshots
npm run sync:pages      # updates only pages in the database; preserves other records
npm run check:pages     # verifies page bodies, navigation, policies and local media
npm run seed            # loads it all into Postgres
npm run check:media     # asserts every /media reference resolves on disk (currently 0 missing)
npm run lqip            # samples one average colour per photo → client/src/data/lqip.json
```

News and gallery views use the committed `public-content.json` snapshot if the API
is unavailable on static hosting. A real API 404 for an unpublished article is
respected. Live notices, scheduled events, contact submissions and administration
still require Express. Older calendars, admission notices and fee schedules retain
their academic-year labels; source PDFs remain external when downloads are blocked.

`lqip` drives `components/Img.jsx`: each photograph holds its own average colour while
the file is in flight, so images fade up out of their own tone rather than popping in
over white. It costs 2.4 KB gzipped for all 172 photographs — a colour per image
instead of a base64 thumbnail. Re-run it whenever images are added to `public/media`.

Notes on the recovery:

- Theme demo content was excluded — the archive holds ~2,000 URLs, but only ~33 are
  genuine College pages. The rest are 2017 health-blog posts and `lesson-copy-copy-copy`
  duplicates left over from the theme.
- The old site used WP Hide & Security Enhancer, which renames WordPress paths
  (`wp-content/uploads` → `degniboo`, `wp-includes` → `kaluksis`). The scripts map these back.
- News dates rendered only as "12 Jun" with no year. Years are recovered from the
  WordPress upload path (`/media/2025/06/…`), which matches when a post was written.
- The gallery uses the College's own curation from the archived `/gallery/` page
  (Campus Life, Staff Routine) rather than every file in the media library.

## Testing

```bash
npm start                        # in one terminal
node scripts/smoke-test.mjs      # 36 checks: public API, contact form, auth, admin CRUD, noticeboard
```

Two browser tools drive headless Edge over the DevTools Protocol:

```bash
node scripts/screenshot.mjs http://localhost:4000/ 390 shot.png   # real device viewport
node scripts/find-overflow.mjs http://localhost:4000/ 390         # lists elements past the viewport edge
```

Use `screenshot.mjs` rather than Edge's `--screenshot` flag: the flag renders at a
viewport wider than the window and crops the result, which makes correct mobile
layouts look broken.

## Not carried over

LearnPress courses and the WooCommerce cart/checkout were dropped by decision — the
course pages were unused theme demo data, and removing them accounts for most of the
speed gain over the WordPress original.


You open the portal at **`/portal`**. Locally that's http://localhost:5173/portal. The route is in [App.jsx:85](client/src/App.jsx#L85). It's a standalone sign-in screen with three tabs (Students, Staff, Admin), and the tab you need depends on who you're signing in as.

## 1. Website admin (the "Admin" tab → `/admin`)

All three tabs go through the one backend that `npm run dev` starts, so there's
nothing else to run. You do need a `server/.env` first. The backend won't start
without it, and the portal then shows a 504 error (see [If sign-in fails](#if-sign-in-fails)).

```bash
npm install
cp server/.env.example server/.env   # set DATABASE_URL, JWT_ACCESS_SECRET and JWT_REFRESH_SECRET
npm run db:generate
npm run db:migrate                   # Colport tables
npm run seed                         # website tables and content
npm run seed:colport                 # demo students and staff for step 2
npm run dev                          # backend on :4000, site on :5173
```

Sign in with:
- **`admin` / `fosco-admin`**: the development default from [seed.js:120](server/src/seed.js#L120). You can override it with `ADMIN_USER` / `ADMIN_PASSWORD`.
- Notice-poster accounts: `registry`, `academic`, `finance`, `src` and `sports`. Each one's password is `fosco-<username>`, for example `registry` / `fosco-registry`.

## 2. Students (Howfar) and Staff (Adboard)

These tabs sign in through the Colport API, which the same backend serves at
`/api/colport/api`. After sign-in you go to `/howfar/` (students) or `/adboard/`
(staff) on the same origin. There's no separate Colport, Howfar or Adboard process
and no extra ports.

The demo accounts come from [seed.js](colport/backend/src/scripts/seed.js) (`npm run seed:colport`):

- **Student:** index number `FSCE/PRI/21/0048` or `adjekwaboat@gmail.com`
- **Staff:** `it@fosco.edu`, `principal@fosco.edu`, `registry@fosco.edu`, `accounts@fosco.edu` and others
- **Password:** `ChangeMe@123` by default

The seeded accounts are set to require a password on first use (`passwordSetupRequired: true`). So the first time you sign in, the portal sends you to the app's one-time-code screen to set a password. With `OTP_DELIVERY_MODE=log` in `server/.env`, the code is printed in the backend's console instead of being emailed or texted. After that, you sign in with the password you chose.

If you only want to see the admin side, you can skip `db:migrate` and `seed:colport`. You still need the three variables in `server/.env`, because the backend checks for them at startup.

### Lecturers (Lectures in Adboard)

Lekcha, the separate learning platform, was folded into Howfar and Adboard.
Students see their lectures in Howfar (Academics). Lecturers sign in to Adboard:
any staff account marked `isLecturer` (or `staffType` lecturer or dual) gets the
`lecturer` role at sign-in, which adds a **Lectures** section with *My timetable*
and *My courses*. Those list the timetable slots and course allocations that
name the lecturer (first and last name), read-only: heads of department allocate
courses and Academic Affairs sets the timetable. Staff who also hold an office
see both in one sidebar. The seed adds `lecturer@fosco.edu` with sample courses.

## If sign-in fails

- **"Sign in failed" with a 504.** The frontend on :5173 couldn't reach the backend on :4000. Usually the backend crashed at startup. Look at the `server` lines in the `npm run dev` output. The most common message is `Missing required env vars: JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, DATABASE_URL`, which means `server/.env` is missing or incomplete.
- **Upgrading from the old layout, where Colport ran on its own.** Colport used to read `colport/backend/.env`, which is now ignored. Copy its values into `server/.env` and set `PORT=4000`. To keep using its existing database, put that database's address in either `DATABASE_URL` or `COLPORT_DATABASE_URL`.
- **"Invalid credentials. OTP recovery is now enabled."** That account has had too many wrong passwords. Use the "Use a one-time code" link and read the code from the backend console. Running `npm run seed:colport` again won't help, because it only sets a password when it first creates an account.
