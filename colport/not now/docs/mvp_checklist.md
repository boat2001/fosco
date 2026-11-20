# MVP Manual Checklist

## Backend
- [ ] `npm run dev` starts without errors and `/health` responds
- [ ] `X-College-Id` required for college-scoped endpoints
- [ ] JWT access + refresh tokens issued and validated
- [ ] Paystack initialize returns `authorization_url`
- [ ] Paystack webhook updates `Payment` and `FeeAccount`
- [ ] Socket.io connects and can join rooms

## Adboard (Admin Web)
- [ ] Admin login with seeded user works
- [ ] Create and edit announcements
- [ ] Ticket list and status update works
- [ ] Office chat threads and messages load
- [ ] Settings update saves

## Howfar (Student Web)
- [ ] Student login works
- [ ] Dashboard summary renders
- [ ] Fees overview loads and paystack init works
- [ ] Announcements feed loads and marks read
- [ ] Tickets list + create works
- [ ] Chat threads and messages load

## Godview
- [ ] Admin login works
- [ ] KPI overview renders and filters work

## Mobile
- [ ] Login and dashboard load
- [ ] Fees, announcements, tickets, chat, profile render

## Desktop
- [ ] Electron app opens and loads Adboard

## Staging/Prod Readiness
- [ ] `backend/.env.staging` and `backend/.env.production` configured
- [ ] Nginx proxy + SSL configured for API and web apps
- [ ] PM2 process list shows both staging/prod API
- [ ] Static builds deployed to `/var/www/colport/*`
- [ ] Webhook endpoint reachable from Paystack
- [ ] Backups enabled for PostgreSQL
