# Colport Production Setup

## 1. Production baseline
- Domain routing:
  - `api.<domain>` -> backend
  - `howfar.<domain>` -> howfar frontend
  - `adboard.<domain>` -> adboard frontend
  - `godview.<domain>` -> godview frontend
- TLS: terminate with your ingress/load balancer or reverse proxy.
- Database: PostgreSQL 16+ with regular backups.

## 2. Configure environment files
- Backend:
  - Copy `backend/.env.production.example` to `backend/.env.production`
  - Fill JWT, OTP, Paystack, SMS, Email, CORS, and OTP unlock policy values (`PASSWORD_FAILURE_OTP_THRESHOLD`, `OTP_FALLBACK_WINDOW_MINUTES`)
- Frontends:
  - Copy each `*.env.production.example` and set `VITE_API_BASE_URL` to your API URL

## 3. Build and run with Docker Compose
From repo root:

```bash
docker compose -f deploy/docker-compose.production.yml --env-file deploy/.env.production up -d --build
```

Create `deploy/.env.production` for runtime values like ports and database credentials:

```dotenv
POSTGRES_DB=colport
POSTGRES_USER=colport
POSTGRES_PASSWORD=change-me
DATABASE_URL=postgresql://colport:change-me@postgres:5432/colport
BACKEND_PORT=4000
HOWFAR_PORT=8080
ADBOARD_PORT=8081
GODVIEW_PORT=8082
HOWFAR_VITE_API_BASE_URL=https://api.your-domain.com/api
ADBOARD_VITE_API_BASE_URL=https://api.your-domain.com/api
GODVIEW_VITE_API_BASE_URL=https://api.your-domain.com/api
```

## 4. Database migration + seed
Run once after deployment:

```bash
docker compose -f deploy/docker-compose.production.yml exec backend npx prisma migrate deploy
docker compose -f deploy/docker-compose.production.yml exec backend npm run seed
```

## 5. Configure Paystack webhook
- URL: `https://api.<domain>/api/payments/webhook`
- Events: `charge.success`, `charge.failed`
- Save webhook secret into `PAYSTACK_WEBHOOK_SECRET`

## 6. Required production controls
- Secret storage: keep `.env.production` out of git and rotate secrets quarterly.
- Backups:
  - PostgreSQL daily full backup + 15-minute WAL/archive if available.
  - Retain minimum 30 days.
- Monitoring:
  - `/health` and `/ready` checks.
  - Alert on repeated 5xx from `/api/payments/webhook` and `/api/auth/*/request-otp`.
- Logging:
  - Centralize container logs.
  - Retain audit/payment logs for compliance.

## 7. Go-live checklist
- All env vars set and validated on backend startup.
- Paystack test payment successful in staging.
- OTP delivery works for both SMS and email channels.
- Howfar and Adboard can authenticate and load live DB-backed dashboards.
- Webhook events update payment statuses correctly.
- Backups and restore drill tested.
