# VPS Deployment (Staging + Production)

This guide assumes a single VPS hosting both staging and production. Adjust as needed.

## Prerequisites
- Ubuntu 22.04+ (or similar)
- Node.js 18+ and npm
- PostgreSQL (local or managed)
- Nginx
- PM2 (`npm i -g pm2`)

## Directory Layout (suggested)
```
/var/www/colport/staging/{adboard,howfar,godview}
/var/www/colport/prod/{adboard,howfar,godview}
/opt/colport (repo checkout)
```

## Backend Env Files
Create:
- `backend/.env.staging`
- `backend/.env.production`

Required vars:
```
DATABASE_URL=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
PAYSTACK_SECRET_KEY=
PAYSTACK_WEBHOOK_SECRET=
APP_BASE_URL=
CORS_ORIGINS=
NODE_ENV=
PORT=
API_RATE_LIMIT_MAX=
AUTH_RATE_LIMIT_MAX=
REQUEST_BODY_LIMIT=
```

## Build Frontends
From repo root:
```
cd adboard && npm ci && npm run build
cd ../howfar && npm ci && npm run build
cd ../godview && npm ci && npm run build
```
Copy `dist` outputs to the VPS web roots for staging or prod.

## PM2
Use the provided config:
- `deploy/pm2/ecosystem.config.cjs`

Start:
```
pm2 start deploy/pm2/ecosystem.config.cjs
pm2 save
```

## Nginx
Use the templates in `deploy/nginx/` and update:
- domains
- root paths
- SSL certificates

Example steps:
```
cp deploy/nginx/colport-staging.conf /etc/nginx/sites-available/colport-staging.conf
cp deploy/nginx/colport-prod.conf /etc/nginx/sites-available/colport-prod.conf
ln -s /etc/nginx/sites-available/colport-staging.conf /etc/nginx/sites-enabled/
ln -s /etc/nginx/sites-available/colport-prod.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

## SSL
Use Certbot or your preferred SSL tool and update Nginx server blocks.

## Post-Deploy Checks
- `curl https://<api-domain>/health`
- `curl https://<api-domain>/ready`
- Login from adboard/howfar/godview
- Test Paystack initialize and webhook

## Notes
- Frontend builds bake `VITE_API_BASE_URL` at build time. Set staging/prod `.env` before building.
- Mobile apps should use `EXPO_PUBLIC_API_BASE_URL` pointing to the staging or prod API host.
