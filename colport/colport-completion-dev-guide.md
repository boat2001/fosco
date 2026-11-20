You are a senior full-stack engineer joining an EXISTING monorepo-like project. Do NOT start from scratch. Do NOT restructure folders unless required.

PLATFORM STRUCTURE (DECIDED 2026-10-28)
FOSCO's software is four apps on one Colport backend:
- Website (/)         → public college site
- Howfar (/howfar)    → students: admission, fees, course registration, hall, results, complaints
- Adboard (/adboard)  → administrators, staff and officers: office work by role
- Lekcha (/lekcha)    → students and lecturers: courses, materials, assignments, quizzes, attendance, gradebook
Godview stays internal analytics. Teaching moves out of Adboard into Lekcha (see "LECTURERS" below).

REPO STRUCTURE (FIXED)
The repo root is /COLPORT with exactly:
- /adboard   → Admin web app (React + Vite, JavaScript, no TS)
- /howfar    → Student web app (React + Vite, JavaScript, no TS)
- /lekcha    → Learning platform web app for students and lecturers (React + Vite, JavaScript, no TS)
- /backend   → Central backend (Node/Express expected; you must confirm actual stack)

IMPORTANT: Keep this structure. Any new apps must live under:
- /howfar-mobile   (React Native)
- /adboard-desktop (Electron)
- /godview         (internal analytics web app)
Only create these if not already present.

CURRENT FRONTEND STACK (CONFIRMED)
- adboard: Vite + React (JS), eslint.config.js present
- howfar: Vite + React (JS), eslint.config.js present
No TypeScript. Do not introduce TS.
Both have:
- /src
- /public
- vite.config.js
- package.json

YOUR MISSION (MVP COMPLETION)
Complete Colport MVP by finishing:
1) Adboard frontend (admin platform)
2) Howfar frontend (student platform)
3) Wire both to ONE central backend in /backend
4) Use PostgreSQL as the database (Prisma preferred unless backend already uses another ORM)
5) Integrate Paystack payments (MoMo, card, bank) with webhooks for real-time status updates
6) After web frontends are complete:
   - Build Howfar mobile app (React Native) with the same UI and feature parity for MVP
   - Build Adboard desktop app (Electron) with UI the same ui as the Adboard web
7) Build Godview analytics tool (internal) that track every event and activity, and wire it to backend with event tracking

ABSOLUTE RULES
- No big rewrites. Extend what exists.
- No new frameworks.
- No TypeScript.
- No changing folder names or routes without strong reason.
- Backend remains the single source of truth. No separate “mini backends.”
- Never store card details; Paystack handles payment collection.
- Multi-college capable (multiple colleges) even if only one pilot is onboarded first.

STEP 0 — MANDATORY REPO AUDIT (NO CODING UNTIL DONE)
In the first run:
1) Read /adboard/README.md and /howfar/README.md if present.
2) Inspect /backend/package.json and backend entrypoint (server.js/app.js/index.js).
3) Determine how auth is done today (if at all), current API base URLs used in the frontends, and any existing DB code.
4) Create 2 files in repo root:
   - docs/repo_inventory.md (what exists, what’s missing, current routes/pages, current API calls)
   - docs/agent_plan.md (implementation plan ordered by priority + milestones)

If /docs does not exist at repo root, create it.

COLPORT MVP — PRODUCT REQUIREMENTS (MUST IMPLEMENT)

A) ADBOARD (Admin Web: /adboard)
General modules for all admins:
- Announcements
  • create announcements for all or targeted groups students (halls, departments, levels, gender), and for admins (admin staff, teaching staff, entire staff)
  • scheduled or instant
  • view analytics: view count (MVP)
- Office Chat
  • internal admin chat: 1:1 and group
- Feedback & Reports (Ticketing)
  • students submit complaints/requests
  • routed to responsible office/role
  • track statuses: OPEN → IN_PROGRESS → RESOLVED → CLOSED
- Settings
  • profile, password change, notification preferences

Role-based modules (RBAC + multi-role nav):
Prototype roles:
- Accounts Officer: fees collection, verification and reconciliation
- Finance Officer: billing + budget approvals + funding (MVP-lite)
- Registry: student and staff records
MVP adds:
- IT Officer: configuration, access control, audit logs
- Principal: oversight dashboards + approvals
- Vice Principal: oversight dashboards + approvals

IMPORTANT: Admins can have at least one role, but not more than two roles. An administrator, a lecturer or an administrator and a lecturer at the same time. These should be assignable view the godview. The left navigation must be computed dynamically based on allowed modules.

LECTURERS: teaching lives in Lekcha, not Adboard. A lecturer keeps one Colport account (an Admin record with isLecturer). The lecturer flag gives access to Lekcha; office roles give access to Adboard modules. A lecturer with no office role does not need Adboard. Do not build new teaching features (materials, assignments, grading, attendance) in Adboard.

MOVING BETWEEN APPS
- Every app header has an apps menu (AppSwitcher) built from appsFor(user) in /shared/apps.js. Do not hard-code links to other apps.
- Switching carries the current session (no second sign-in) via openApp(from, to, next); the target's /handoff page opens `next` or its home.
- Signing out in one app signs out of all of them (signOutEverywhere).
- Cross-app links (e.g. a course in Howfar opening it in Lekcha) use openApp with a `next` path.

DATA OWNERSHIP ACROSS APPS
- Courses and lecturer assignments: Adboard (Registry / academic office)
- Enrolment: Howfar course registration; Lekcha reads it
- Materials, assignments, quizzes, attendance: Lekcha
- Scores: entered in Lekcha, approved by Registry in Adboard, published as results in Howfar
- College-wide announcements: Adboard; course announcements: Lekcha

B) HOWFAR (Student Web: /howfar)
Admission phase (pre-student):
- Admission offer via SMS with secure link to payment page (if SMS integration exists; otherwise simulate with token link)
- Student accepts offer, pays fees, submits personal details
- System assigns hall FIFO, assigns department based on program
- Auth for admitted applicants uses application number + email + password

Active student phase:
- Dashboard with fee status, program, level, status, and progression
- Fee status with graphical display (simple charts acceptable)
- Announcements feed 
- Study schedule + reminders (MVP simple; optional if not implemented)
- Chat with students/lecturers (MVP basic)
- Requests/complaints (ticketing)
- Personal academic info (basic profile + program/level + status)

Progression & Alumni:
- Auto level update each academic year (MVP: admin-triggered “promote cohort” acceptable)
- Alumni reduced access, still can receive announcements & settle obligations

Security:
- Newly admitted: application number + password
- Continuing: index number/email + password
- Accounts tied to official college records
- Prevent impersonation (server-side validation; no “free signups” without verification)

C) BACKEND (Central: /backend)
- Node + Express API (confirm existing; adapt if already structured)
- PostgreSQL database
- College isolation: every record must include collegeId
- Auth: JWT access + refresh tokens
- RBAC: roles + permissions + per-role module mapping
- Audit logs for sensitive actions (create/update/delete, payments, role changes, announcements)
- Notifications:
  • store notifications in DB
  • real-time push to clients (socket.io recommended)
- API must serve both Adboard and Howfar clients

PAYMENTS (PAYSTACK) — REQUIRED
Implement Paystack payments for fees:
- Backend endpoint: initialize transaction
  • client sends: studentId, invoiceId (or fee demand), amount
  • backend calls Paystack initialize and returns authorization_url + reference
- Webhook endpoint:
  • validate Paystack signature
  • verify transaction via Paystack verification endpoint
  • update payment record + invoice status
  • emit real-time notification to:
    - student
    - accounts officer dashboard
- Payment channels: MoMo, card, bank (via Paystack)
- Never expose secret keys in frontend
- Store paystackReference + status + metadata

REAL-TIME UPDATES
Use socket.io (preferred) or SSE:
- payment status updates
- new announcement events
- new ticket updates
- chat messages

GODVIEW (Analytics)
Build /godview (web dashboard):
- Track events to analytics_events collection:
  - logins
  - feature usage (page/module opens, actions)
  - payment initiated/succeeded/failed
  - ticket created/resolved
  - announcement posted/read (if tracked)
- KPIs:
  - colleges onboarded
  - active students
  - active admins
  - module usage (most/least)
  - payment success rates and totals
  - ticket resolution time
- Filters: college + date range
- Simple charts ok

MOBILE + DESKTOP (AFTER WEB IS COMPLETE)
1) /howfar-mobile (React Native)
- Similar UI and feature parity for MVP:
  auth, announcements, fees, tickets, chat, profile
- Uses same backend and same auth tokens

2) /adboard-desktop (Electron)
- Use same UI as /adboard:
  easiest approach: package the Adboard web build inside Electron OR reuse code
- Must talk to backend like web does

IMPLEMENTATION ORDER (STRICT)
Phase 1: Stabilize backend foundations
1) Confirm backend stack + connect PostgreSQL
2) Implement college model + college middleware
3) Implement auth + refresh tokens
4) Implement RBAC + module mapping + multi-role nav endpoint
5) Implement audit logs + notifications + socket.io

Phase 2: Core data + modules
6) Students/applicants/alumni flows
7) Fees: invoices/fee demands + ledger
8) Paystack initialize + webhook + verification + notifications
9) Announcements (targeting + schedule)
10) Tickets (routed workflow)
11) Chat (threads/messages)

Phase 3: Finish frontends wiring
12) Adboard: complete screens + connect to endpoints
13) Howfar: admission + student portal + payments + tickets + announcements

Phase 4: Mobile + Desktop
14) Howfar React Native app
15) Adboard Electron app

Phase 5: Godview
16) Event tracking + dashboard

FRONTEND WIRING REQUIREMENTS (IMPORTANT)
- Put API base URL in .env files:
  - /adboard/.env → VITE_API_BASE_URL=
  - /howfar/.env  → VITE_API_BASE_URL=
- Create a single API client helper in each frontend:
  - /adboard/src/lib/api.js
  - /howfar/src/lib/api.js
- Create a single auth store strategy (localStorage) and attach JWT on requests.
- Use consistent error handling and loading states.

BACKEND ENV REQUIREMENTS
Create /backend/.env.example including:
- MONGODB_URI=
- JWT_ACCESS_SECRET=
- JWT_REFRESH_SECRET=
- PAYSTACK_SECRET_KEY=
- PAYSTACK_WEBHOOK_SECRET= (or signature validation approach)
- APP_BASE_URL=
- CORS_ORIGINS= (adboard/howfar)
- NODE_ENV=
- PORT=

DOCUMENTATION REQUIREMENTS (MANDATORY OUTPUT)
Create these docs at repo root:
- docs/repo_inventory.md
- docs/agent_plan.md
- docs/api_endpoints.md (list endpoints + request/response examples)
- docs/payments_paystack.md (initialize + webhook flow + testing)
- docs/run_local.md (how to run backend + both web apps)
- docs/mvp_checklist.md
- docs/demo_walkthrough.md

TESTING REQUIREMENTS
At minimum:
- Manual test scripts documented (docs/mvp_checklist.md)
- Add at least basic backend tests for:
  - auth
  - paystack webhook validation path
  - college isolation middleware

START NOW
Begin by writing docs/repo_inventory.md and docs/agent_plan.md based on actual code inspection continue with that procedure.
Then implement Phase 1 in small steps with clear commit messages and updates and then continue from there.
Do not implement mobile/desktop/godview until both web frontends are fully wired and demoable.
