# Run Colport Locally

## Prerequisites
- Node.js 18+ and npm
- PostgreSQL running locally or a cloud connection string
- Paystack test keys (optional, required for payment init/webhook tests)

## Backend
1. Copy `backend/.env.example` to `backend/.env` and fill values (`DATABASE_URL` required).
2. Install dependencies:
   - `cd backend`
   - `npm install`
3. Generate Prisma client:
   - `npx prisma generate`
4. Run migrations (first time):
   - `npx prisma migrate dev --name init`
5. (Optional) Seed data:
   - `node src/scripts/seed.js`
   - Admin: `it@fosco.edu` / `adboard`
   - Student: `student@fosco.edu` / `howfar`
   - College ID: `foso` (use as `collegeId` during login)
6. Start dev server:
   - `npm run dev`
7. Check health: `http://localhost:4000/health`

## Adboard (Admin Web)
1. Copy `adboard/.env.staging.example` to `adboard/.env`.
2. Set `VITE_API_BASE_URL` to your backend (e.g. `http://localhost:4000`).
3. Run:
   - `cd adboard`
   - `npm install`
   - `npm run dev`

## Howfar (Student Web)
1. Copy `howfar/.env.staging.example` to `howfar/.env`.
2. Set `VITE_API_BASE_URL` to your backend.
3. Run:
   - `cd howfar`
   - `npm install`
   - `npm run dev`

## Godview
1. Copy `godview/.env.staging.example` to `godview/.env`.
2. Set `VITE_API_BASE_URL` to your backend.
3. Run:
   - `cd godview`
   - `npm install`
   - `npm run dev`

## Howfar Mobile (Expo)
1. Copy `howfar-mobile/.env.example` to `howfar-mobile/.env`.
2. Set `EXPO_PUBLIC_API_BASE_URL`.
3. Run:
   - `cd howfar-mobile`
   - `npm install`
   - `npm start`

## Adboard Desktop (Electron)
1. Ensure Adboard dev server is running.
2. Run:
   - `cd adboard-desktop`
   - `npm install`
   - `ADBOARD_URL=http://localhost:5174 npm start`
