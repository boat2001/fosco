# Repo Inventory

Date: 2026-02-06

## Snapshot
- Repo root: d:/Projects/colport
- Apps present: adboard (React + Vite), howfar (React + Vite), godview (React + Vite)
- Backend present: Node + Express + Prisma (PostgreSQL) in backend/
- Mobile: howfar-mobile (Expo / React Native)
- Desktop: adboard-desktop (Electron)
- Docs + deploy: docs/, deploy/ with pm2/nginx configs

## Top-level structure
- adboard/ (admin web app)
- howfar/ (student web app)
- backend/ (central API)
- godview/ (analytics web app)
- howfar-mobile/ (Expo app)
- adboard-desktop/ (Electron wrapper)
- docs/ (run_local, api_endpoints, payments, demo, checklist)
- deploy/ (pm2 + nginx templates)

## Adboard (admin web)
- Stack: React 18 + Vite, JavaScript only
- Package: adboard/package.json
- Env: adboard/.env (VITE_PORT=5174, VITE_API_BASE_URL=http://localhost:4000/api)
- Routing: adboard/src/App.jsx
  - Login: /
  - Protected routes:
    - /it-dashboard, /systems, /projects
    - /principal-dashboard, /management, /finance, /academics
    - /accounts-dashboard, /payments, /reconciliation
    - /finance-dashboard, /billing, /approvals
    - /registry-dashboard, /students, /staff
    - /vice-dashboard, /admissions, /committees
    - /announcements, /feedback, /office-chat, /settings
    - /my-account
- Auth: adboard/src/components/resources/AuthContext.jsx (localStorage session)
- API: adboard/src/lib/api.js (JWT + refresh + X-College-Id header)
- Charts: adboard/src/api/charts.js

## Howfar (student web)
- Stack: React 18 + Vite, JavaScript only
- Package: howfar/package.json
- Env: howfar/.env (VITE_PORT=5173, VITE_API_BASE_URL currently points to 10.172.130.186:4000/api)
- Routing: howfar/src/App.jsx
  - Login: /
  - Protected routes: /student-dashboard, /fees, /academics, /announcements,
    /members-chat, /notifications, /settings, /my-account, /admission
- Auth: howfar/src/components/resources/AuthContext.jsx
- Data: howfar/src/components/resources/DataContext.jsx
  - Uses API endpoints: /users/me, /notifications, /fees/summary,
    /announcements/feed, /academics/schedule

## Backend (central API)
- Stack: Node + Express + Prisma (PostgreSQL)
- Entrypoint: backend/src/server.js, app: backend/src/app.js
- DB connections: Prisma client with multi-schema PostgreSQL
- Auth: JWT access + refresh (backend/src/controllers/authController.js)
- College scoping: backend/src/middleware/college.js
- Realtime: socket.io wired in backend/src/server.js
- Models: backend/prisma/schema.prisma (College, Admin, Student, Payment, FeeAccount, Announcement, Ticket, Chat, AnalyticsEvent, etc.)
- Tests: backend/tests (auth, college middleware, paystack webhook)
- Seed: backend/src/scripts/seed.js (demo college + users + sample data)

## Godview (analytics web)
- Stack: React 18 + Vite
- Env: godview/.env (VITE_API_BASE_URL=http://localhost:4000/api)
- API: godview/src/lib/api.js
- Uses /auth/admin/login and /analytics/overview

## Howfar Mobile (Expo)
- Stack: React Native + Expo
- Env: howfar-mobile/.env.example (EXPO_PUBLIC_API_BASE_URL)
- Auth: AsyncStorage, API helper in howfar-mobile/src/lib/api.js

## Adboard Desktop (Electron)
- Electron wrapper that loads Adboard web URL in dev
- Entry: adboard-desktop/main.js (ADBOARD_URL env)

## Documentation present
- docs/api_endpoints.md
- docs/payments_paystack.md
- docs/run_local.md
- docs/mvp_checklist.md
- docs/demo_walkthrough.md
- docs/agent_plan.md

## Gaps / Risks (current)
- Docs drift: repo_inventory + agent_plan should be kept in sync with backend changes
- College scoping: ensure collegeId is supplied on all scoped routes (header or param)
- Student login UX vs API: UI allows index/application/email; backend accepts identifier, but copy should be kept aligned
- Admission auth (application number + email) uses admissions flow, not full auth
- Godview runs locally and expects reachable API base URL

