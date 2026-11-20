# Auth Flow (OTP First + Password Backup)

## Admin endpoints
- `POST /api/auth/admin/request-otp`
- `POST /api/auth/admin/verify-otp`
- `POST /api/auth/admin/set-password`
- `POST /api/auth/admin/login` (password backup)

## Student endpoints
- `POST /api/auth/student/request-otp`
- `POST /api/auth/student/verify-otp`
- `POST /api/auth/student/set-password`
- `POST /api/auth/student/login` (password backup)

## Behavior
1. User submits identifier (`institutional/personal email`, `phone`, `indexNo`, or `applicationNumber`) and optional `collegeId`.
2. Backend resolves `collegeId` using provided code, domain mapping, index prefix, or application records.
3. OTP is issued, persisted as an auth challenge, and delivered through configured SMS/email provider.
4. On OTP verification:
   - if password setup is required, return `setupToken`;
   - else return session (`accessToken`, `refreshToken`).
5. First sign-in is OTP-first: users with `passwordSetupRequired=true` must verify OTP and set password.
6. After password setup, password becomes the default sign-in method.
7. OTP sign-in is restricted to recovery and unlocks only after `PASSWORD_FAILURE_OTP_THRESHOLD` failed password attempts (default `3`), within `OTP_FALLBACK_WINDOW_MINUTES`.
8. Refresh token usage is validated against stored token hashes (revocation-aware).

## Delivery providers
- SMS: `Termii` (default) or `Twilio`
- Email: `Resend` (default) or `SendGrid`
- Local/dev mode can run with `OTP_DELIVERY_MODE=log`
