
# ADBOARD MVP DEVELOPMENT GUIDE
## Colport Ecosystem – Admin Platform (Web Only)

Version: MVP v1.0  
Scope: Web Application  
Audience: Frontend & Backend Engineers  
Status: Implementation Guide  

---

## 1. What Adboard Is

Adboard is the **administrative platform of Colport**.  
It is a **college management system** used by officers and staff to run daily academic and administrative operations.

Adboard is:
- Role-based
- Permission-driven
- Auditable
- Centralized

Adboard is NOT:
- A chat app
- A social platform
- A student portal (that is Howfar)

---

## 2. MVP Scope (STRICT)

For MVP, we build **ONLY WEB** and **ONLY these offices**:

### Included in MVP
- General Modules
- Accounts Office
- Finance Office
- Registry
- IT Office
- Principal
- Vice Principal

### Excluded (Post-MVP)
- Mobile apps
- AI modules
- Advanced analytics
- Lecturer, SRC, Hall, Library, etc.

If it’s not listed above, it is **out of scope**.

---

## 3. General Navigation Modules (ALL ADMINS)

These modules appear for every admin, regardless of role.

### 📢 ANNOUNCEMENTS
Purpose: Official one-to-many communication.

Features:
- Institution-wide announcements
- Targeted announcements (hall, department, level, role)
- Scheduled publishing
- Attachments (PDF, images)
- Read receipts / view counts
- Pin / archive
- Edit history (audit log)

Rules:
- Not chat
- Replies optional
- Always auditable

---

### 💬 FEEDBACK
Purpose: Structured bottom-up communication.

Features:
- Complaints, suggestions, reports
- Category selection
- Assignment to departments
- Status tracking (Received → In Review → Resolved)
- Threaded responses

Rules:
- Private by default
- Clear ownership
- SLA tracking

---

### 🏢 OFFICE CHAT
Purpose: Internal staff collaboration.

Features:
- One-to-one chats
- Office group chats
- File sharing
- Search
- Mute / archive

Rules:
- No students
- Logged activity
- No mass broadcast abuse

---

### ⚙️ SETTINGS
Purpose: Controlled personalization.

Features:
Personal:
- Profile
- Password
- Notifications
- Theme / language

Role-based:
- Permissions (read-only view)
- Default dashboard

System:
- Sessions
- Activity log

---

## 4. ROLE-BASED MODULES (MVP)

### 🔧 IT OFFICE
Dashboard:
- System uptime
- Active users
- Issue reports
- Integration status

Systems:
- User access & roles
- Backups
- API integrations (Bank, MoMo, SMS)

Projects:
- IT requests
- Deployment tracking

---

### 🎓 PRINCIPAL
Dashboard:
- Institution KPIs
- Finance summary
- Academic performance
- Pending approvals

Management:
- Policy approvals
- Staff oversight
- Committees

Finance:
- Revenue overview
- Major approvals

Academics:
- Performance trends
- Accreditation readiness

---

### 🎓 VICE PRINCIPAL
Dashboard:
- Admissions stats
- Academic progress

Admissions:
- Intake tracking
- Acceptance rates

Academics:
- Timetables
- Lecturer compliance

Committees:
- Reports
- Resolutions

---

### 💰 ACCOUNTS OFFICE
Dashboard:
- Daily collections
- Pending payments
- Alerts

Payments:
- Student payments
- Receipts
- Refunds

Reconciliation:
- Bank vs system
- MoMo vs system
- Daily balancing

---

### 💼 FINANCE OFFICE
Dashboard:
- Budget utilization
- Pending approvals

Billing:
- Fee setup
- Student billing
- Special charges

Approvals:
- Expense requests
- Department funding

---

### 🗂 REGISTRY
Dashboard:
- Student population
- Records issues

Students:
- Admissions
- Profiles
- Index numbers
- Status changes

Staff:
- Appointments
- Promotions
- Leaves

---

## 5. DASHBOARD DESIGN RULES

Dashboards:
- Summary only
- Non-interactive
- “View more” links

Details:
- Live on main pages (Analytics, Payments, Records)

---

## 6. UI / UX DESIGN SYSTEM

Colors:
- Primary Blue: #1F6AE1
- Neutral Dark: #1F2937
- Light Background: #F9FAFB

Typography:
- Headings: Inter / Poppins
- Body: Inter
- Font scale: 12 / 14 / 16 / 20 / 24

Spacing:
- 8px base system
- Cards: 16–24px padding

Components:
- Stat cards
- Tables
- Filters
- Empty states

---

## 7. BUILD ORDER (IMPORTANT)

1. Layout + Sidebar + Header
2. General Modules
3. Accounts Dashboard + Payments
4. Finance Dashboard + Billing
5. Registry Dashboard + Records
6. IT Dashboard + Systems
7. Principal / Vice dashboards

---

## 8. FINAL RULE

If it:
- Breaks auditability
- Adds social noise
- Bypasses roles

It does NOT belong in Adboard MVP.
