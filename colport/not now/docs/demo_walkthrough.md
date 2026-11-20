# Colport Demo Walkthrough

Last updated: 2026-02-06

This guide walks through a full MVP demo of Colport (Adboard, Howfar, Godview, mobile, and desktop) using the current project setup.

## 0) Prerequisites
- Node.js + npm
- PostgreSQL running locally or a valid `DATABASE_URL`
- Paystack keys (for payment demo)

## 1) Environment setup
1) Backend env:
   - Copy `backend/.env.example` to `backend/.env`
   - Fill `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PAYSTACK_SECRET_KEY`
2) Frontend env (already in repo):
   - `adboard/.env` and `howfar/.env` use `VITE_API_BASE_URL=http://localhost:4000/api`
3) Optional: run seed to create demo users:
   - `cd backend`
   - `npm install`
   - `npm run seed`

Demo users (seed):
- Admin: `it@fosco.edu` / `adboard`, `accounts@fosco.edu` \ `adboard`
- Student: `student@fosco.edu` / `howfar`

## 2) Start services
1) Backend:
   - `cd backend`
   - `npm install`
   - `npm run dev`
2) Adboard:
   - `cd adboard`
   - `npm install`
   - `npm run dev`
3) Howfar:
   - `cd howfar`
   - `npm install`
   - `npm run dev`
4) Godview:
   - `cd godview`
   - `npm install`
   - `npm run dev`
5) Howfar Mobile:
   - `cd howfar-mobile`
   - `npm install`
   - `npm run start`
6) Adboard Desktop:
   - `cd adboard-desktop`
   - `npm install`
   - `npm run dev`

## 3) Adboard demo (Admin web)
1) Login
   - Visit Adboard web app.
   - Sign in with the admin credentials and college ID `foso`.
2) Dashboard and role navigation
   - Confirm the left nav renders modules for the active role.
   - Open `My Account` and switch role (if lecturer role is enabled).
3) Announcements
   - Create a draft announcement.
   - Publish and pin an announcement.
   - Verify it appears in the list with status changes.
4) Feedback & reports (Tickets)
   - Open Feedback.
   - Update status and assignment of a ticket.
   - Add a response and confirm it appears in the thread.
5) Office chat
   - Select a thread and send a message.
6) Settings
   - Update profile settings.
   - Change password.
   - Revoke an active session.

## 4) Howfar demo (Student web)
1) Login
   - Sign in as the student with college ID `foso`.
2) Dashboard
   - Confirm greeting + overview cards.
   - View announcements summary.
3) Fees
   - Confirm fee breakdown and payment history.
   - Click "Pay now" to initialize a payment.
4) Announcements
   - Open announcement feed, read an item, confirm it moves to "Read".
5) Members chat
   - Open chat, start a message.
6) Settings + Profile
   - Update settings and export data.
   - Visit "My Account" and edit profile.

7) Admission (public)
   - Visit `/admission?collegeId=foso` to complete the admission steps.

## 5) Howfar mobile demo
1) Login
   - Use student credentials in the mobile app with college ID `foso`.
2) Dashboard
   - Verify fee status, announcements, upcoming items.
3) Fees
   - Tap "Pay now" and confirm payment initialization message.
4) Announcements
   - Open and mark as read.
5) Requests
   - Submit a ticket.
6) Chat
   - Send a message to a thread.
7) Profile
   - Update name/phone and save.

## 6) Adboard desktop demo
1) Launch Electron app
   - In dev, it loads the Adboard web URL.
2) Login
   - Same admin credentials as web (college ID `foso`).
3) Validate navigation + key modules
   - Announcements, Feedback, Office Chat, Settings.

## 7) Godview demo
1) Launch Godview and sign in if required.
2) Verify KPIs:
   - Active students, active admins, payment success, ticket resolution time.
3) View analytics panels:
   - Payment health donut
   - Module usage list
   - Activity sparkline
   - Latest events feed
4) Confirm recent payments table renders.

## 8) Paystack payment demo (optional)
1) Initialize a payment from Howfar Fees.
2) Complete payment in Paystack test mode.
3) Confirm webhook updates:
   - Payment record status updated
   - Fee account balance adjusts
   - Notifications sent (if enabled)

## 9) Demo checklist (quick)
- Admin login works
- Student login works
- Announcement create + publish works
- Ticket status update works
- Payment initialize works
- Godview renders KPIs
- Mobile app runs on emulator or device
- Desktop app wraps Adboard web


