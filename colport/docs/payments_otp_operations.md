# Payments + OTP Operations Guide

## Recommended providers
- Payments: `Paystack`
- SMS OTP: `Termii` (default) or `Twilio`
- Email OTP: `Resend` (default) or `SendGrid`

## Backend endpoints
- Initialize payment: `POST /api/payments/initialize`
- Paystack webhook: `POST /api/payments/webhook`
- List payments: `GET /api/payments`
- Admin manual payment: `POST /api/payments`
- Admin status update: `PATCH /api/payments/:id`
- Student OTP request: `POST /api/auth/student/request-otp`
- Student OTP verify: `POST /api/auth/student/verify-otp`
- Admin OTP request: `POST /api/auth/admin/request-otp`
- Admin OTP verify: `POST /api/auth/admin/verify-otp`

## Payment flow
1. Frontend calls `/api/payments/initialize`.
2. Backend creates a `pending` payment row and calls Paystack initialize API.
3. Backend returns Paystack `authorization_url`.
4. User completes checkout on Paystack.
5. Paystack sends webhook to `/api/payments/webhook`.
6. Backend verifies webhook signature and verifies transaction with Paystack API.
7. Payment status updates to `success`/`failed`; fee account and notifications update automatically.

## OTP flow
1. Frontend calls `request-otp` with channel `sms` or `email`.
2. Backend allows OTP when either:
   - first sign-in password setup is required, or
   - password recovery is unlocked after failed password attempts.
3. Backend creates OTP challenge and delivers OTP through configured provider.
4. Delivery metadata is stored in OTP challenge metadata (`provider`, `messageId`, `mode`).
5. Frontend calls `verify-otp` with `challengeId` and `otp`.
6. Backend validates hash + TTL + attempt count, then creates session or password-setup token.

## OTP unlock policy (cost control)
- Password is the default sign-in method.
- OTP is forced only for first-time sign-in setup (`passwordSetupRequired=true`).
- OTP recovery unlocks after `PASSWORD_FAILURE_OTP_THRESHOLD` failed password attempts (default `3`).
- Recovery OTP remains available for `OTP_FALLBACK_WINDOW_MINUTES` (default `30`) and then requires another failed password attempt to re-open.

## Required production environment
- Payment:
  - `PAYSTACK_SECRET_KEY`
  - `PAYSTACK_WEBHOOK_SECRET`
  - `PAYSTACK_CALLBACK_URL`
- OTP:
  - `OTP_DELIVERY_MODE=live`
  - SMS (`SMS_PROVIDER=termii`): `TERMII_API_KEY`, `TERMII_SENDER_ID`
  - SMS (`SMS_PROVIDER=twilio`): `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
  - Email (`EMAIL_PROVIDER=resend`): `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
  - Email (`EMAIL_PROVIDER=sendgrid`): `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`

## Paystack dashboard setup
1. Configure webhook URL: `https://api.<your-domain>/api/payments/webhook`
2. Subscribe to events: `charge.success`, `charge.failed`
3. Keep webhook secret in `PAYSTACK_WEBHOOK_SECRET`
4. Use live key in production and test key in staging

## Operational checks
- API health: `GET /health`
- DB readiness: `GET /ready`
- Confirm webhook processing:
  - Check `payments` table for status updates.
  - Check `notifications` table for payment updates.
- Confirm OTP delivery:
  - In `Notification` (`type=auth_otp`), inspect `metadata.delivery`.

## Incident playbook
- Webhook failures:
  1. Verify `PAYSTACK_WEBHOOK_SECRET`.
  2. Verify public HTTPS endpoint is reachable.
  3. Re-send failed events from Paystack dashboard.
- OTP failures:
  1. Confirm provider credentials and sender identity.
  2. Check provider account balance/limits.
  3. Temporarily set `OTP_DELIVERY_MODE=log` in staging only (not production).
