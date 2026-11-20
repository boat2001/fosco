/**
 * Shared demo data for all adboard modules.
 * Import from here — never define local demo students or staff in individual dashboards.
 * Every module (Accounts, Registry, etc.) reports on this same population.
 *
 * Institution: Fosco College of Education (FSCE)
 * Halls: Aboabo · Essah · Obiri · Quayson
 * Departments: Education · Science · Maths & ICT · Languages ·
 *              Social Sciences · Creative Arts · Vocational
 * Programs: Primary Education · JHS Education
 */

const THIS_YEAR = new Date().getFullYear();
const LAST_YEAR = THIS_YEAR - 1;

// ─── Builder helpers ─────────────────────────────────────────────────────────

const buildStudentGroup = (prefix, level, hall, department, male, female, statusFn) => {
  const total = male + female;
  return Array.from({ length: total }, (_, i) => ({
    id:         `demo-student-${prefix}-${i + 1}`,
    level,
    hall,
    department,
    gender:     i < male ? "Male" : "Female",
    ...statusFn(i)
  }));
};

// ─── Students ────────────────────────────────────────────────────────────────
//
// Level 100  → all admitted  (38 students)
// Level 200  → mostly active, 2 suspended, 1 transferred  (37 students)
// Level 300  → mostly active, 2 dropped  (36 students)
// Level 400  → active + 5 graduated this year + 2 graduated last year  (32 students)
//
// Totals: admitted 38 | continuing 93 | graduated 7 | inactive 5 | total 143
//
// Department totals: Education 35 · Science 18 · Maths & ICT 20 · Languages 17
//                    Social Sciences 20 · Creative Arts 16 · Vocational 17

export const DEMO_STUDENTS = [
  // ── Level 100 (new intake — all admitted) ────────────────────────
  ...buildStudentGroup("l100a", "Level 100", "Aboabo", "Education",   11, 9,
    ()  => ({ status: "admitted" })),
  ...buildStudentGroup("l100b", "Level 100", "Essah",  "Science",     10, 8,
    ()  => ({ status: "admitted" })),

  // ── Level 200 (continuing — a few inactive) ──────────────────────
  ...buildStudentGroup("l200a", "Level 200", "Obiri",   "Maths & ICT", 8, 12,
    (i) => i < 17 ? { status: "active" }
                  : i < 19 ? { status: "suspended" }
                           : { status: "transferred" }),
  ...buildStudentGroup("l200b", "Level 200", "Quayson", "Languages",   9,  8,
    ()  => ({ status: "active" })),

  // ── Level 300 (continuing — a few dropped out) ───────────────────
  ...buildStudentGroup("l300a", "Level 300", "Aboabo", "Social Sciences", 10, 10,
    (i) => i < 19 ? { status: "active" } : { status: "dropped" }),
  ...buildStudentGroup("l300b", "Level 300", "Obiri",  "Creative Arts",    9,  7,
    (i) => i < 15 ? { status: "active" } : { status: "dropped" }),

  // ── Level 400 (final year — some have graduated) ─────────────────
  ...buildStudentGroup("l400a", "Level 400", "Essah",   "Vocational", 7, 10,
    (i) => i < 5 ? { status: "graduated", graduatedAt: `${THIS_YEAR}-03-15T00:00:00.000Z` }
                 : i < 7 ? { status: "graduated", graduatedAt: `${LAST_YEAR}-06-20T00:00:00.000Z` }
                          : { status: "active" }),
  ...buildStudentGroup("l400b", "Level 400", "Quayson", "Education",  6,  9,
    ()  => ({ status: "active" }))
];

// ─── Student groups (kept for any module that needs the raw group structure) ─

export const DEMO_STUDENT_GROUPS = [
  { level: "Level 100", hall: "Aboabo",  male: 11, female:  9 },
  { level: "Level 100", hall: "Essah",   male: 10, female:  8 },
  { level: "Level 200", hall: "Obiri",   male:  8, female: 12 },
  { level: "Level 200", hall: "Quayson", male:  9, female:  8 },
  { level: "Level 300", hall: "Aboabo",  male: 10, female: 10 },
  { level: "Level 300", hall: "Obiri",   male:  9, female:  7 },
  { level: "Level 400", hall: "Essah",   male:  7, female: 10 },
  { level: "Level 400", hall: "Quayson", male:  6, female:  9 }
];

// ─── Year-series (last 10 years) ─────────────────────────────────────────────

const CY = new Date().getFullYear(); // current year

export const DEMO_INTAKE_BY_YEAR = [
  { year: String(CY - 9), count: 35 },
  { year: String(CY - 8), count: 38 },
  { year: String(CY - 7), count: 42 },
  { year: String(CY - 6), count: 31 },
  { year: String(CY - 5), count: 28 },
  { year: String(CY - 4), count: 45 },
  { year: String(CY - 3), count: 48 },
  { year: String(CY - 2), count: 51 },
  { year: String(CY - 1), count: 47 },
  { year: String(CY),     count: 38 }
];

export const DEMO_GRADUATES_BY_YEAR = [
  { year: String(CY - 9), count: 22 },
  { year: String(CY - 8), count: 25 },
  { year: String(CY - 7), count: 28 },
  { year: String(CY - 6), count: 24 },
  { year: String(CY - 5), count: 20 },
  { year: String(CY - 4), count: 30 },
  { year: String(CY - 3), count: 34 },
  { year: String(CY - 2), count: 37 },
  { year: String(CY - 1), count: 38 },
  { year: String(CY),     count: 31 }
];

// ─── Staff ───────────────────────────────────────────────────────────────────
//
// Academic 28 (Education 5, Science 5, Maths & ICT 5, Languages 4,
//              Social Sciences 4, Creative Arts 3, Vocational 2)
// Administrative 10 (Registry 7, Finance 3)
// Domestic 4 (Facilities 4)
// Total: 42

export const DEMO_STAFF_GROUPS = [
  { type: "academic",       department: "Education",       count:  5 },
  { type: "academic",       department: "Science",         count:  5 },
  { type: "academic",       department: "Maths & ICT",     count:  5 },
  { type: "academic",       department: "Languages",       count:  4 },
  { type: "academic",       department: "Social Sciences", count:  4 },
  { type: "academic",       department: "Creative Arts",   count:  3 },
  { type: "academic",       department: "Vocational",      count:  2 },
  { type: "administrative", department: "Registry",        count:  7 },
  { type: "administrative", department: "Finance",         count:  3 },
  { type: "domestic",       department: "Facilities",      count:  4 }
];

export const DEMO_STAFF = DEMO_STAFF_GROUPS.flatMap((group, groupIndex) =>
  Array.from({ length: group.count }, (_, index) => ({
    id:         `demo-staff-${groupIndex + 1}-${index + 1}`,
    type:       group.type,
    department: group.department,
    status:     "active"
  }))
);

// ─── Staff hierarchy (sunburst tree) ─────────────────────────────────────────
//
// Root 42 → Academic 28 | Administrative 10 | Domestic 4
// Hex colors used directly — SVG fill does not resolve CSS custom properties.

export const DEMO_STAFF_SUNBURST = {
  name: "Staff",
  value: 42,
  children: [
    {
      name: "Academic",
      value: 28,
      fill: "#1e88e5",
      children: [
        {
          name: "Education",
          value: 5,
          children: [
            { name: "Primary Ed.",  value: 3 },
            { name: "JHS Ed.",      value: 2 }
          ]
        },
        {
          name: "Science",
          value: 5,
          children: [
            { name: "Physics",   value: 2 },
            { name: "Chemistry", value: 2 },
            { name: "Biology",   value: 1 }
          ]
        },
        {
          name: "Maths & ICT",
          value: 5,
          children: [
            { name: "Mathematics", value: 3 },
            { name: "ICT",         value: 2 }
          ]
        },
        {
          name: "Languages",
          value: 4,
          children: [
            { name: "English", value: 2 },
            { name: "French",  value: 2 }
          ]
        },
        {
          name: "Social Sciences",
          value: 4,
          children: [
            { name: "History",   value: 2 },
            { name: "Geography", value: 2 }
          ]
        },
        {
          name: "Creative Arts",
          value: 3,
          children: [
            { name: "Visual Arts", value: 2 },
            { name: "Music",       value: 1 }
          ]
        },
        {
          name: "Vocational",
          value: 2,
          children: [
            { name: "Catering",  value: 1 },
            { name: "Woodwork",  value: 1 }
          ]
        }
      ]
    },
    {
      name: "Administrative",
      value: 10,
      fill: "#2e7d32",
      children: [
        {
          name: "Registry",
          value: 7,
          children: [
            { name: "Admissions",   value: 3 },
            { name: "Records",      value: 2 },
            { name: "Stu. Affairs", value: 2 }
          ]
        },
        {
          name: "Finance",
          value: 3,
          children: [
            { name: "Accounts", value: 2 },
            { name: "Payroll",  value: 1 }
          ]
        }
      ]
    },
    {
      name: "Domestic",
      value: 4,
      fill: "#ff9800",
      children: [
        {
          name: "Facilities",
          value: 4,
          children: [
            { name: "Maintenance", value: 2 },
            { name: "Security",    value: 1 },
            { name: "Cleaning",    value: 1 }
          ]
        }
      ]
    }
  ]
};
