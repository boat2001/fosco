# Paystack Payments

## Environment
Set these in `backend/.env` (or staging/prod env files):
- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_WEBHOOK_SECRET` (optional, falls back to secret key)

## Initialize Payment
Endpoint: `POST /api/payments/initialize`

Body:
```
{
  "amount": 2500,
  "invoiceId": "INV-001",
  "studentId": "<optional>"
}
```

Flow:
1. Backend creates a pending `Payment` record.
2. Backend calls Paystack initialize and returns `authorization_url` + `reference`.
3. Client redirects user to `authorization_url`.

## Webhook Handling
Endpoint: `POST /api/payments/webhook`

Behavior:
- Validates signature using `x-paystack-signature` and raw body.
- Accepts `charge.success` and `charge.failed` events.
- Optionally verifies reference via Paystack `/transaction/verify/:reference`.
- Updates `Payment` status and `FeeAccount` ledger.

## Testing
- Use Paystack test keys in staging.
- Point webhook to your staging API host, e.g. `https://staging-api.example.com/api/payments/webhook`.
- For local testing, expose the backend with a secure tunnel and set that URL in Paystack dashboard.

## Expected Data Updates
- `Payment`: `status`, `channel`, `paidAt`, `metadata`.
- `FeeAccount`: `paidAmount`, `balance`, `paymentHistory`.
