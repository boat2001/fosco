const resource = (title, endpoint, columns, fields = [], openStatuses = []) => ({ title, endpoint, columns, fields, openStatuses });

// Records described here are served by older office endpoints. Every other resource
// key a page lists is an office record type described by the server (/api/offices/_meta).
export const officerResources = {
  approvals: resource("Approval requests", "/approvals", ["title", "department", "amount", "requestedBy", "status"], ["title", "department", "amount", "requestedBy"], ["Pending"]),
  fees: resource("Fee schedule", "/fees/items", ["name", "amount", "category", "appliesTo", "status"], ["name", "amount", "category", "appliesTo"]),
  access: resource("User access", "/systems/users", ["name", "role", "access"]),
  integrations: resource("Integrations", "/systems/integrations", ["name", "owner", "status"]),
  backups: resource("Backup schedules", "/systems/backups", ["name", "frequency", "nextRun"], ["name", "frequency", "nextRun"]),
  requests: resource("IT requests", "/it/requests", ["title", "owner", "priority", "status"], ["title", "owner", "priority"], ["Open"]),
  deployments: resource("Deployments", "/it/deployments", ["name", "environment", "status"], ["name", "environment"]),
  staff: resource("Staff oversight", "/staff", ["name", "department", "role", "status"]),
  teaching: resource("Teaching staff", "/staff", ["name", "department", "email", "status"]),
  admissions: resource("Admission intakes", "/admissions", ["programme", "applicants", "accepted", "status"]),
  committees: resource("Committee reports", "/committees", ["name", "report", "status"], ["name", "report"]),
  reconciliation: resource("Bank reconciliation", "/reconciliation", ["date", "source", "statementTotal", "systemTotal", "variance", "status"], [], ["Open"]),
  auditTrail: resource("System audit trail", "/offices/audit-log", ["createdAt", "actorRole", "action", "entityType", "entity"]),
};

/**
 * One office: a dashboard showing all of its registers, plus a page per register.
 * `pages` maps a route path to [page title, subtitle, resource keys].
 */
const office = (role, dashboard, title, subtitle, pages) => ({
  role,
  pages: {
    [dashboard]: {
      title,
      subtitle,
      resources: [...new Set(Object.values(pages).flatMap(([, , keys]) => keys))],
      links: Object.entries(pages).map(([path, [pageTitle]]) => [pageTitle, path]),
    },
    ...Object.fromEntries(Object.entries(pages).map(([path, [pageTitle, pageSubtitle, keys]]) => [path, { title: pageTitle, subtitle: pageSubtitle, resources: keys }])),
  },
});

const offices = [
  office("lecturer", "lecturer-dashboard", "Lectures", "The courses you teach and when and where you teach them. Heads of department allocate courses; Academic Affairs sets the timetable.", {
    "my-lectures": ["My timetable", "Your weekly lectures by semester, with venues.", ["my-lectures"]],
    "my-courses": ["My courses", "Courses allocated to you, by academic year.", ["my-courses"]],
  }),
  office("academic", "academic-dashboard", "Academic Affairs", "Lecture timetable and examination schedule for the college.", {
    timetable: ["Timetable", "Weekly lecture slots by level and semester. Venue clashes are refused.", ["timetable"]],
    exams: ["Examinations", "End-of-semester, mid-semester and resit papers.", ["exams"]],
  }),
  office("hod", "hod-dashboard", "Head of Department", "Courses and teaching in your department.", {
    department: ["Course allocations", "Who teaches which course this academic year.", ["allocations"]],
    "department-staff": ["Teaching staff", "Lecturers you can allocate courses to.", ["teaching"]],
  }),
  office("quality_assurance", "quality-assurance-dashboard", "Quality Assurance", "Reviews of teaching, assessment and services.", {
    "quality-reviews": ["Reviews", "Plan reviews and record ratings and findings.", ["quality-reviews"]],
  }),
  office("sts", "sts-dashboard", "Supported Teaching in Schools", "Student teachers on placement and their lesson scores.", {
    placement: ["Placements", "Partner schools, mentors and supervisors.", ["placements"]],
    scoring: ["Scoring", "Observed lessons and supervisor scores.", ["sts-assessments"]],
  }),
  office("student_affairs", "student-affairs-dashboard", "Student Affairs", "Student welfare, discipline and submissions to the office.", {
    affairs: ["Cases", "Welfare, discipline and accommodation cases.", ["welfare-cases"]],
    submissions: ["Submissions", "Petitions, requests and proposals from students.", ["submissions"]],
  }),
  office("counsellor", "counsellor-dashboard", "Counselling Unit", "Sessions are confidential: only the counsellor can see them.", {
    counselling: ["Sessions", "Counselling sessions and follow-ups.", ["counselling-sessions"]],
    guidance: ["Guidance", "Group guidance and orientation programmes.", ["guidance"]],
  }),
  office("hall_master", "hall-dashboard", "Hall Administration", "Room allocations and incidents in the halls.", {
    hall: ["Rooms", "Room and bed allocations by academic year.", ["hall-allocations"]],
    "hall-incidents": ["Incidents", "Incidents reported in the halls.", ["hall-incidents"]],
  }),
  office("src", "src-dashboard", "SRC Office", "Activities and student issues the SRC is handling.", {
    operations: ["Activities", "Events, projects and campaigns.", ["src-activities"]],
    desk: ["Issues desk", "Issues raised by students and where they were escalated.", ["src-desk"]],
  }),
  office("procurement", "procurement-dashboard", "Procurement", "Requisitions and the approved supplier list.", {
    requisitions: ["Requisitions", "Purchase requests from departments.", ["requisitions"]],
    suppliers: ["Suppliers", "Supplier contacts and status.", ["suppliers"]],
  }),
  office("stores", "stores-dashboard", "Stores", "Stock balances and the receipts and issues that change them.", {
    stock: ["Stock", "Items held, balances and reorder levels.", ["stock"]],
    supply: ["Receipts and issues", "Every movement in or out of stores. Movements cannot be edited.", ["stock-movements"]],
  }),
  office("maintenance", "maintenance-dashboard", "Maintenance", "Repairs and planned maintenance across the college.", {
    "work-orders": ["Work orders", "Reported faults and repair jobs.", ["work-orders"]],
    "planned-maintenance": ["Planned work", "Recurring maintenance and when it is next due.", ["planned-maintenance"]],
  }),
  office("estate", "estate-dashboard", "Estate Office", "College buildings, land and capital projects.", {
    properties: ["Properties", "Buildings and land, their condition and use.", ["properties"]],
    "estate-projects": ["Projects", "Construction and renovation projects.", ["estate-projects"]],
  }),
  office("transport", "transport-dashboard", "Transport", "The college fleet and trip bookings.", {
    vehicles: ["Fleet", "Vehicles, drivers and service dates.", ["vehicles"]],
    trips: ["Trips", "Trip requests and bookings. A vehicle cannot be double-booked.", ["trips"]],
  }),
  office("librarian", "library-dashboard", "Library", "The catalogue and books on loan.", {
    catalogue: ["Catalogue", "Titles held and copies available.", ["library-items"]],
    loans: ["Loans", "Books issued, due and returned.", ["library-loans"]],
  }),
  office("secretary", "secretary-dashboard", "College Secretary", "Correspondence and the meetings of college boards and committees.", {
    correspondence: ["Correspondence", "The register of letters in and out.", ["correspondence"]],
    meetings: ["Meetings", "Board and committee meetings.", ["meetings"]],
  }),
  office("auditor", "auditor-dashboard", "Internal Audit", "Findings, and read-only access to the records under review.", {
    "audit-findings": ["Findings", "Audit observations and management responses.", ["audit-findings"]],
    auditing: ["Records under review", "Funding approvals, reconciliation, procurement and stores.", ["approvals", "reconciliation", "requisitions", "stock"]],
    "audit-trail": ["Audit trail", "Recorded actions across Adboard, newest first.", ["auditTrail"]],
  }),
];

export const officerPages = {
  "it-dashboard": { title: "ICT Office", subtitle: "Keep college systems connected and daily operations moving.", resources: ["integrations", "requests", "deployments", "backups"], links: [["Systems", "systems"], ["Projects", "projects"]] },
  systems: { title: "Systems", subtitle: "Review access, integration health and backup schedules.", resources: ["access", "integrations", "backups"] },
  projects: { title: "IT projects", subtitle: "Track service requests and deployment activity.", resources: ["requests", "deployments"] },
  "finance-dashboard": { title: "Finance Office", subtitle: "Review requests and maintain the college fee schedule.", resources: ["approvals", "fees"], links: [["Billing", "billing"], ["Approvals", "approvals"]] },
  billing: { title: "Billing", subtitle: "Manage published fee items, categories and applicable levels.", resources: ["fees"] },
  approvals: { title: "Approvals", subtitle: "Review departmental requests and record funding decisions.", resources: ["approvals"] },
  "principal-dashboard": { title: "Principal's overview", subtitle: "A shared view of staff, funding requests and college governance.", resources: ["approvals", "staff", "committees"], links: [["Management", "management"], ["Finance", "finance"], ["Academics", "academics"]] },
  management: { title: "College management", subtitle: "Review staff oversight and committee reports.", resources: ["staff", "committees", "approvals"] },
  finance: { title: "Financial oversight", subtitle: "Review funding decisions and the current fee schedule.", resources: ["approvals", "fees"] },
  academics: { title: "Academic oversight", subtitle: "Review teaching staff and programme admission capacity.", resources: ["teaching", "admissions"] },
  "vice-dashboard": { title: "Vice Principal's overview", subtitle: "Coordinate admissions, teaching and committee activity.", resources: ["admissions", "teaching", "committees"], links: [["Admissions", "admissions"], ["Academics", "academics"], ["Committees", "committees"]] },
  admissions: { title: "Admissions", subtitle: "Compare programme applicants and accepted intake numbers.", resources: ["admissions"] },
  committees: { title: "Committees", subtitle: "Keep committee reports and follow-up work in one place.", resources: ["committees"] },
  ...Object.assign({}, ...offices.map((item) => item.pages)),
};

export const officerRouteRoles = {
  "it-dashboard": ["it_office"], systems: ["it_office"], projects: ["it_office"],
  "finance-dashboard": ["finance_office"], billing: ["finance_office"], approvals: ["finance_office"],
  "principal-dashboard": ["principal"], management: ["principal"], finance: ["principal"],
  academics: ["principal", "vice_principal"], "vice-dashboard": ["vice_principal"],
  admissions: ["vice_principal"], committees: ["vice_principal"],
  ...Object.fromEntries(offices.flatMap((item) => Object.keys(item.pages).map((path) => [path, [item.role]]))),
};
