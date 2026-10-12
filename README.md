# FOSCO — Foso College of Education

A React + Express rebuild of [fosco.edu.gh](https://fosco.edu.gh), replacing the previous
WordPress stack (Unicoach theme, Elementor, LearnPress, WooCommerce, Revolution Slider).

All content, photography and page copy is the College's own, recovered from the site itself.

## Stack

| Layer | Choice |
|---|---|
| Front-end | React 18 + Vite, plain CSS (no UI framework) |
| Routing | react-router-dom |
| Back-end | Express 4, run as a Vercel function at `/api` |
| Database | Neon Postgres via `pg` |
| Uploads | Vercel Blob (local folder in development) |
| Auth | JWT in an httpOnly cookie, bcrypt password hashes |
| Assets | 175 original images served locally, immutable-cached |
| Type | Public Sans, Red Hat Display, Rajdhani — the original theme's families, self-hosted |

Production bundle: **~86 KB gzipped** (54 KB React, 21 KB app, 11 KB CSS). The admin
console is a separate 4 KB chunk and is not in the public bundle.

## Quick start

```bash
npm install
cp server/.env.example server/.env   # set DATABASE_URL to a Neon (or local) Postgres
npm run seed     # creates the tables, loads content, creates the admin user
npm run dev      # Express on :4000, Vite on :5173 — open http://localhost:5173
```

For a production-style run:

```bash
npm run build    # builds client/dist
npm start        # Express serves the API and the built SPA on :4000
```

### Deploying (Vercel + Neon)

Everything runs on one Vercel project: the built SPA from the CDN, and the Express
API as a serverless function (`api/index.js`), which `vercel.json` routes `/api/*` to.

1. In Vercel, set `DATABASE_URL` (Neon, pooled), `JWT_SECRET` and `NODE_ENV=production`,
   and connect a Blob store (it adds `BLOB_READ_WRITE_TOKEN`) for admin image uploads.
   Uploads are capped at 4 MB, under Vercel's request-body limit.
2. Seed the live database once, from your machine, with the live `DATABASE_URL` and an
   `ADMIN_PASSWORD` of your choosing:
   `NODE_ENV=production ADMIN_PASSWORD=… DATABASE_URL=… npm run seed`.
   In production the seed refuses to run without `ADMIN_PASSWORD`, and skips the demo
   notices and the office accounts with default passwords. It is safe to re-run.
3. For the portal sign-in, set `VITE_COLPORT_API_URL`, `VITE_HOWFAR_URL` and
   `VITE_ADBOARD_URL` to the Colport deployments, and redeploy so the build picks them up.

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
  src/seed.js      loads .scrape/content into SQLite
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
  accounts and land in `/admin`. See `colport/docs/college_website_signin.md`, including
  the local ports (Colport API on 4100, Howfar 5175, Adboard 5176).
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
