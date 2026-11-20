# Agent Plan

Date: 2026-02-06

## Goal
Complete the MVP per colport-completion-dev-guide.md in the required order, without rewriting existing frontends.

## Status recap (current repo)
- Backend foundations exist: Express app, Prisma/PostgreSQL, JWT auth, college middleware, models, socket.io.
- Core endpoints exist for announcements, tickets, chat, fees, payments, analytics, admissions, IT, systems, approvals.
- Frontends are partially wired to API but still have UX/API mismatches and demo-only content.

## Phase 1: Close critical gaps (now)
1) Update docs to match actual repo state and remove misleading instructions.
2) Enforce college scoping at login and in client storage/headers.
3) Align student login UX with backend (email/index/application number).
4) Audit API response shapes vs frontend expectations and fix mismatches.
5) Harden auth flows (switch role token refresh, session handling).

## Phase 2: Finish MVP wiring (web)
6) Adboard: ensure all general modules use real endpoints and update state.
7) Howfar: ensure dashboard, fees, announcements, tickets, chat, admission flow use real endpoints.
8) Add/verify realtime updates for payments, announcements, tickets, chat.

## Phase 3: Analytics + event tracking
9) Emit analytics events from backend (logins, module usage, payments, tickets).
10) Godview: remove mock fallback, rely on live API (with safe empty states).

## Phase 4: Mobile + Desktop
11) Howfar-mobile: align auth/college and core endpoints.
12) Adboard-desktop: ensure consistent API base URL and production packaging path.

## Immediate next steps
- Verify collegeId handling in frontends (login + admission link).
- Run backend tests (auth, college middleware, paystack webhook).
- Validate Godview local refresh against live data.

