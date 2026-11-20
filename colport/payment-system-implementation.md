You are implementing Colport’s payment system END-TO-END: backend + UI/UX in Howfar (student app) and Adboard (admin app).

========================
CRITICAL IMPLEMENTATION RULES (READ FIRST)
========================
1) DO NOT delete, clear, rewrite, or redesign existing pages/routes/components in Howfar or Adboard.
2) Howfar:
   - Create a NEW page/route called "Payments" ONLY IF it does not already exist.
   - This Payments page must be accessible ONLY by clicking the existing “Pay Fees” button on the Fees page.
   - Do NOT add new nav items or replace existing Fees UI. Minimal change: wire the button to /payments.
3) Adboard:
   - DO NOT clear or recreate the existing Payments page/routes.
   - ONLY add new UI sections/components for: Pending Verification, Collected (Verified), Rejected, and notification badge/popups.
   - All additions must preserve existing layout, styles, and content.
4) Payments UX must be fewer steps but secure:
   - When student clicks “Pay Fees”, open the Payments page immediately with required info and actions.
   - Keep steps minimal: show balances + buttons for instant pay (Paystack) and manual pay (bank slip proof).

========================
CONTEXT (WHY WE ARE DOING THIS)
========================
Ghanaian Colleges of Education (e.g., FOSCO) current process:
- Students pay fees via:
  1) Cash deposit at bank (teller) OR
  2) Direct MoMo transfer
- Students then go to Accounts Office with pay-in slips/MoMo SMS as proof.
- Accounts officers may only request bank/momo statements periodically, so instant confirmation is not always possible.
- Students lack visibility into fees, arrears, and payment history.

Colport is introducing a modern system:
- Instant payments via Paystack (MoMo, card, bank transfer/virtual) with automatic confirmation (webhooks).
- Legacy methods remain supported to avoid disruption.
- We gradually nudge students to instant methods (less friction, faster confirmation).

DESIGN GOALS
- Support legacy flows without chaos.
- Show students immediate feedback: “submitted” vs “verified”.
- Verified payments affect arrears; under-review does not.
- Accounts officers can verify quickly with an audit trail.
- Do NOT depend on statement import/CSV/OCR.

HARD CONSTRAINTS (MUST FOLLOW)
1) DO NOT implement statement import, CSV import, OCR, or statement feeds.
2) Allowed confirmation sources only:
   - Paystack webhooks (AUTO-VERIFIED)
   - Direct Bank API / Direct MoMo API lookups/webhooks IF available & configured (AUTO-VERIFIED)
   - Human verification by Accounts Officer (MANUAL-VERIFIED)
3) Every payment MUST be tied to a Colport invoiceCode (invoice). No open payments.
4) Proof uploads can be faked; treat them as “UNDER REVIEW”. They do NOT affect official arrears until verified.
5) Admin verification:
   - Pending verification bucket
   - Verify or reject (reason required)
   - Only VERIFIED affects arrears & “payments collected”.

STACK
- Frontend: React (Vite), JS, react-router-dom
- Backend: Express
- DB: PostgreSQL (Prisma preferred if not already chosen)

================================
A) DOMAIN MODEL (DB) — REQUIRED
================================
(Keep same as prior spec; implement without breaking existing schema. If tables already exist, extend them.)

Institution
PaymentChannel: PAYSTACK | BANK_TELLER | MOMO_DIRECT | BANK_API | MOMO_API (mode AUTO/MANUAL)
FeeInvoice: invoiceCode, studentId (name + index/app no), period/year, totalAmount, amountPaidVerified, amountPendingReview, status
PaymentAttempt: INITIATED | UNDER_REVIEW | AUTO_VERIFIED | MANUAL_VERIFIED | REJECTED | CANCELLED | FAILED
PaymentEvidence: BANK_SLIP | MOMO_SCREENSHOT | TXN_REFERENCE_ONLY
PaymentTransaction: PAYSTACK | BANK_API | MOMO_API | MANUAL
StudentBalance: outstanding uses verified only
AuditLog: immutable

=================================
B) BACKEND SERVICES — REQUIRED
=================================
Implement per spec (no statement imports):

- POST /api/payments/initiate-paystack
- POST /api/payments/submit-proof
- POST /api/webhooks/paystack (raw body + HMAC signature verify)
- GET /api/invoices/:id (includes: outstanding, pendingReview, totals)
- GET /api/payments/history (student)
- Admin:
  - GET /api/admin/payments/pending
  - POST /api/admin/payments/:attemptId/verify
  - POST /api/admin/payments/:attemptId/reject (reason required)

Payment application rules:
- UNDER_REVIEW increases invoice.amountPendingReview only.
- VERIFIED moves amount from pendingReview to paidVerified, updates arrears.
- Only VERIFIED appears in “Payments Collected”.

Security:
- Rate-limit proof submissions: max 3/day per invoice
- Duplicate reference detection per institution (block duplicates)
- Idempotent webhook handling (no double credit)

=========================================
C) HOWFAR UI/UX (STUDENT) — EXACTLY WHAT TO CHANGE
=========================================

DO NOT modify existing Fees page UI except:
- Wire the existing “Pay Fees” button to navigate to /payments.

1) Create NEW route/page: /payments
- Only create if it does not exist already.
- If it exists, update it minimally to match this spec without deleting other UI.

When /payments loads:
- Fetch the student’s current invoice and balance info.
- Display required payment controls with minimal steps.

PAYMENTS PAGE UI (use exact copy)

TITLE: “Payments”

Card A: Official Balance
Label: “Official Outstanding”
Subtext: “This updates only after payments are verified.”
Value: GHS {outstanding}

Card B: Under Review (only if amountPendingReview > 0)
Label: “Payments Under Review”
Subtext: “Submitted proofs awaiting verification.”
Value: GHS {amountPendingReview}
Small note: “If verified, your outstanding becomes: GHS {outstanding - amountPendingReview}”

Card C: Current Invoice
Label: “Current Invoice”
Lines:
- “Total Fees: GHS {totalAmount}”
- “Verified Paid: GHS {amountPaidVerified}”
- “Under Review: GHS {amountPendingReview}”
- “Status: {Paid / Partially Paid / Unpaid}”
If pendingReview > 0 show badge: “UNDER REVIEW”

Primary Section: Instant Pay
Section title: “Pay Now (Instant)”
Small copy: “Instant methods confirm automatically. Manual methods require verification.”
Buttons:
- “MoMo (Instant Confirmation)”
- “Card (Instant Confirmation)”
- “Bank Transfer (Instant Confirmation)”

On click:
- Open amount input modal or inline amount field:
  Label: “Amount to pay”
  Helper: “You can pay the full outstanding or make a part payment.”
  Default: outstanding
  Button: “Continue to Payment”

Processing state:
TITLE: “Processing payment…”
Body: “Please wait while we confirm your payment.”
Subtext: “If confirmation takes longer than a minute, don’t worry—your payment is still processing.”

Success:
TITLE: “Payment Confirmed ✅”
Body: “Your payment has been verified automatically and your balance has been updated.”
Button: “Back to Fees”

Delayed:
TITLE: “Payment Pending”
Body: “We haven’t received confirmation yet. This usually updates shortly.”
Buttons: “Refresh Status” and “Back to Fees”

Secondary Section: Manual Pay
Section title: “Pay at Bank (Manual)”
Button: “Pay at Bank (Manual)”
When opened:
- Show configured bank accounts (GCB/ADB etc) with:
  “Account Name: {accountName}”
  “Account Number: {accountNumber}”
  “Amount: GHS {amount}”
  “Reference: {invoiceCode}”
Banner: “IMPORTANT: Tell the teller to use your Reference (Invoice Code).”
Button: “I have paid — Submit proof”

Submit Bank Proof form:
TITLE: “Submit Bank Proof”
Fields:
- “Bank”
- “Slip / Teller Reference” (required)
- “Date of Payment” (required)
- “Upload pay-in slip (recommended)” (optional)
Button: “Submit for verification”
After submit:
TITLE: “Payment Submitted ✅”
Body: “Your proof has been submitted and is under review.”
Note: “Your Official Outstanding will update only after Accounts verifies this payment.”
Button: “Back to Fees”

Payment History link:
Button: “Payment History” (can link to an existing history page if it exists; if not, add a simple list under /payments/history without deleting any other page.)

Errors:
- Duplicate ref: “This reference has already been submitted. Please check and try again.”
- Rate limit: “You’ve submitted too many proofs today. Please try again tomorrow or contact Accounts.”
- Missing invoice: “Invoice not found. Please generate an invoice before paying.”

===========================================
D) ADBOARD UI/UX (ADMIN) — ONLY ADD, DO NOT REPLACE
===========================================

Rule: Do NOT delete or recreate payments page(s). Only add the following:

1) Add “Pending Verification” section/list to existing Payments area
TITLE: “Pending Payment Verification”
Subtitle: “These payments have been submitted by students and require verification.”

Table columns (append if table exists, otherwise add below existing content):
- Invoice
- Student name
- Index no.
- Amount paid
- Arrears (official outstanding)
- Channel
- Reference
- Status
- Evidence
- Action

Actions:
- View
- Verify
- Reject

Verify modal:
TITLE: “Verify Payment”
Body: “Confirm that this payment was received before verifying.”
Checkbox required: “I confirm this payment has been received.”
Notes optional: “Notes (optional)”
Button: “Verify Payment”
Toast: “Payment verified. Student balance updated and they get notified.”

Reject modal:
TITLE: “Reject Payment”
Body: “Provide a reason. The student will be notified.”
Field required: “Rejection reason”
Button: “Reject Payment”
Toast: “Payment rejected. Student notified.”

2) Add counters/widgets (where suitable without redesign):
- “Payments Collected (Verified)”
- “Payments Pending (Under Review)”
- “Outstanding Arrears (Official)”
- “Recent Activity”

3) Add notifications for Accounts Officers:
- When a new UNDER_REVIEW payment is submitted:
  - Show a toast/popup: “New payment pending verification”
  - Show a badge count on the Payments nav item (if nav supports badges)
Use polling (15–30s) or on-focus refresh. No websocket required.

4) Collected & Rejected
If the existing Payments page already has tabs/filters, extend them:
- “Collected (Verified)” includes only AUTO_VERIFIED + MANUAL_VERIFIED
- “Rejected” includes REJECTED with reason
If no tabs exist, add simple filter buttons above the table without removing existing UI.

Admin rule copy (small text):
“Do not verify unless payment is confirmed received.”

=================================
E) REAL-TIME / UPDATES (MVP)
=================================
Use polling only:
- Student payment status: poll invoice every 10–20 seconds after Paystack redirect
- Admin pending queue: poll every 15–30 seconds or on focus
No websocket.

=================================
F) DELIVERABLES
=================================
1) DB migrations + schema updates (non-destructive)
2) Backend routes + webhook signature verification + idempotency
3) Howfar: ONLY add /payments page + link Pay Fees button -> /payments
4) Adboard: ONLY add pending/verify/reject UI into existing Payments area (non-destructive)
5) RBAC enforcement
6) Minimal tests:
   - webhook signature verification
   - idempotent webhook handling
   - verify/reject moves amounts between pending and verified correctly
   - outstanding never reduced by UNDER_REVIEW

Implement inside monorepo:
- /howfar (student)
- /adboard (admin)
- /backend (express)
Match existing conventions and do not break current routing or styling.
