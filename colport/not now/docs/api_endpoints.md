# Colport API Endpoints

Base URL: `/api`

Headers:
- `Authorization: Bearer <accessToken>` for all protected routes
- `X-College-Id: <collegeId>` for college-scoped routes

Health
- `GET /health`
  - Response: `{ "status": "ok", "time": "ISO" }`

Auth
- `POST /api/auth/admin/login`
- `POST /api/auth/student/login`
  - Body: `{ "identifier": "", "password": "", "collegeId": "foso" }`
    - `identifier` can be email or index/application number (students).
  - Response: `{ user, accessToken, refreshToken }`
- `POST /api/auth/refresh`
  - Body: `{ "refreshToken": "" }`
  - Response: `{ "accessToken": "" }`
- `POST /api/auth/change-password`
  - Body: `{ "currentPassword": "", "newPassword": "" }`
- `POST /api/auth/switch-role`
  - Body: `{ "newRole": "" }`
- `POST /api/auth/logout`

Users
- `GET /api/users/me`
- `PATCH /api/users/me`
- `GET /api/users/me/settings`
- `PUT /api/users/me/settings`
- `GET /api/users/me/sessions`
- `DELETE /api/users/me/sessions/:id`
- `POST /api/users/me/switch-role`

Announcements
- `GET /api/announcements`
- `POST /api/announcements`
  - Body: `{ "title": "", "summary": "", "audience": { ... } }`
- `PATCH /api/announcements/:id`
- `GET /api/announcements/feed`
- `POST /api/announcements/:id/read`

Tickets
- `GET /api/tickets`
- `POST /api/tickets`
  - Body: `{ "subject": "", "message": "", "category": "", "priority": "" }`
- `PATCH /api/tickets/:id`
- `POST /api/tickets/:id/responses`
  - Body: `{ "text": "" }`

Chat
- `GET /api/chat/threads`
- `POST /api/chat/threads`
  - Body: `{ "participantIds": [""], "name": "", "type": "group|direct" }`
- `GET /api/chat/threads/:id/messages`
- `POST /api/chat/threads/:id/messages`
  - Body: `{ "text": "" }`
- `GET /api/chat/groups`
- `GET /api/chat/members`
- `POST /api/chat/groups/:id/join`

Fees
- `GET /api/fees/summary`

Payments
- `POST /api/payments/initialize`
  - Body: `{ "amount": 2500, "invoiceId": "INV-001", "studentId": "" }`
  - Response: `{ "authorization_url": "", "reference": "" }`
- `POST /api/payments/webhook`

Notifications
- `GET /api/notifications`
- `PATCH /api/notifications/:id`

Academics
- `GET /api/academics/schedule`
- `GET /api/academics/summary`

Admissions
- `POST /api/admissions/applications` (applicant flow; collegeId required via header or `?collegeId=`)
- `PUT /api/admissions/applications/:id` (applicant flow; collegeId required)

Charts
- `GET /api/charts/fees-trend`
- `GET /api/charts/payment-distribution`
- `GET /api/charts/category-analysis`
- `GET /api/charts/export/:chartType`

Analytics
- `GET /api/analytics/overview`
- `GET /api/analytics/events`
- `POST /api/analytics/events`

Colleges
- `GET /api/colleges` (admin list)
- `GET /api/colleges/me`

Students
- `GET /api/students/overview`

