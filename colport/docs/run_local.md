# Local Run Guide

## Backend
1. Copy `backend/.env.example` to `backend/.env` and fill secrets.
2. Install dependencies in `backend`.
3. Run migrations and Prisma client generation.
4. Start API:
```bash
npm run dev
```

## Godview
1. Copy `godview/.env.example` to `godview/.env`.
2. Start:
```bash
npm run dev
```

## Adboard
1. Copy `adboard/.env.example` to `adboard/.env`.
2. Start:
```bash
npm run dev
```

## Howfar
1. Copy `howfar/.env.example` to `howfar/.env`.
2. Start:
```bash
npm run dev
```

## Minimum test command
```bash
cd backend
npm test
```

## Launch Readiness Checks
Run before release:
```bash
cd backend && npm test
cd ../howfar && npm run lint && npm run build
cd ../adboard && npm run lint && npm run build
cd ../godview && npm run lint && npm run build
```

## Related production docs
- `docs/production_setup.md`
- `docs/payments_otp_operations.md`
