import { rolesTitles } from "./Utils";

const PRIVILEGED_ROLES = new Set(["principal", "vice_principal"]);
const STUDENT_FACING_ROLES = new Set([
  "principal",
  "vice_principal",
  "registry",
  "academic",
  "student_affairs",
  "lecturer",
]);

const ROLE_KEYWORDS = {
  accounts_office: [
    "accounts",
    "fees",
    "payment",
    "payments",
    "receipt",
    "refund",
    "statement",
    "reconciliation",
    "arrears",
    "invoice",
  ],
  finance_office: [
    "finance",
    "budget",
    "approval",
    "expense",
    "revenue",
    "billing",
    "invoice",
    "fund",
  ],
  registry: [
    "registry",
    "admission",
    "enrollment",
    "records",
    "index",
    "student record",
    "transcript",
  ],
  academic: [
    "academic",
    "course",
    "class",
    "results",
    "exam",
    "lecture",
    "attendance",
  ],
  it_office: [
    "it",
    "ict",
    "system",
    "network",
    "portal",
    "integration",
    "server",
    "maintenance",
  ],
  student_affairs: [
    "student affairs",
    "student",
    "welfare",
    "discipline",
    "hostel",
    "hall",
    "counselling",
  ],
  librarian: ["library", "librarian", "book", "resource", "catalog"],
  secretary: ["secretary", "office", "meeting", "memo", "correspondence"],
  auditor: ["audit", "auditor", "compliance", "variance", "risk"],
  procurement: ["procurement", "purchase", "supplier", "tender", "contract"],
  maintenance: ["maintenance", "repair", "fault", "facility", "service request"],
  estate: ["estate", "property", "infrastructure", "facility"],
  stores: ["stores", "inventory", "stock", "warehouse", "supplies"],
  transport: ["transport", "vehicle", "driver", "trip", "fleet"],
  counsellor: ["counselling", "mental health", "support", "counsellor"],
  quality_assurance: ["quality assurance", "qa", "quality", "assessment", "review"],
  sts: ["sts", "student training", "teaching practice"],
  lecturer: ["lecturer", "course", "class", "students", "academic"],
  principal: [],
  vice_principal: [],
};

const GENERIC_NOTIFICATION_TYPES = new Set([
  "general",
  "auth",
  "auth_otp",
  "system",
  "profile",
  "settings",
]);

const normalize = (value) => String(value || "").toLowerCase();

const normalizeRole = (role) => normalize(role).replace(/\s+/g, "_");

const splitTokens = (value) =>
  normalize(value)
    .split(/[^a-z0-9]+/g)
    .map((item) => item.trim())
    .filter((item) => item.length > 2);

const collectRoleSignals = (role) => {
  const normalizedRole = normalizeRole(role);
  const title = rolesTitles[normalizedRole] || normalizedRole;
  const base = [
    normalizedRole,
    ...splitTokens(normalizedRole),
    normalize(title),
    ...splitTokens(title),
    ...(ROLE_KEYWORDS[normalizedRole] || []),
  ];

  return [...new Set(base.map((item) => normalize(item)).filter(Boolean))];
};

const buildTextBlob = (...parts) =>
  parts
    .flat()
    .filter((part) => part !== undefined && part !== null)
    .map((part) => {
      if (typeof part === "string") return part;
      if (typeof part === "object") return JSON.stringify(part);
      return String(part);
    })
    .join(" ")
    .toLowerCase();

const hasSignal = (text, signals) => signals.some((signal) => signal && text.includes(signal));

const detectHintedRoles = (text) => {
  const source = normalize(text);
  return Object.keys(rolesTitles).filter((role) => {
    if (PRIVILEGED_ROLES.has(role)) return false;
    return hasSignal(source, collectRoleSignals(role));
  });
};

const resolveAudienceMeta = (announcement) => {
  const audienceMeta = announcement?.audienceMeta || announcement?.audience;
  if (!audienceMeta) return { scope: "all", filters: {} };

  if (typeof audienceMeta === "string") {
    const lower = normalize(audienceMeta);
    const scope = lower.includes("student")
      ? "students"
      : lower.includes("staff") || lower.includes("office")
      ? "staff"
      : "all";
    return { scope, filters: {} };
  }

  if (typeof audienceMeta === "object") {
    return {
      scope: audienceMeta.scope || "all",
      filters: audienceMeta.filters || {},
    };
  }

  return { scope: "all", filters: {} };
};

const matchesStaffType = (role, staffTypes = []) => {
  if (!Array.isArray(staffTypes) || staffTypes.length === 0) return true;
  if (role === "lecturer") return staffTypes.includes("lecturer");
  return staffTypes.includes("administrator");
};

export const isAnnouncementRelevantToRole = (announcement, role) => {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) return true;
  if (PRIVILEGED_ROLES.has(normalizedRole)) return true;

  const audienceMeta = resolveAudienceMeta(announcement);
  const scope = normalize(audienceMeta.scope || "all");
  const filters = audienceMeta.filters || {};

  if (scope === "all") return true;
  if (scope === "students") {
    return STUDENT_FACING_ROLES.has(normalizedRole);
  }
  if (scope === "staff") {
    if (Array.isArray(filters.roles) && filters.roles.length > 0) {
      if (!filters.roles.map(normalizeRole).includes(normalizedRole)) return false;
    }
    if (!matchesStaffType(normalizedRole, filters.staffTypes)) return false;
    return true;
  }

  const text = buildTextBlob(
    announcement?.title,
    announcement?.summary,
    announcement?.audience,
    announcement?.audienceMeta
  );
  const hintedRoles = detectHintedRoles(text);
  return hintedRoles.length === 0 || hintedRoles.includes(normalizedRole);
};

const extractExplicitRoles = (value) => {
  const list = [];
  if (!value || typeof value !== "object") return list;

  const directKeys = ["role", "targetRole", "audienceRole"];
  directKeys.forEach((key) => {
    if (value[key]) list.push(normalizeRole(value[key]));
  });

  const arrayKeys = ["roles", "targetRoles", "audienceRoles", "notifyRoles"];
  arrayKeys.forEach((key) => {
    if (Array.isArray(value[key])) {
      value[key].forEach((item) => list.push(normalizeRole(item)));
    }
  });

  return [...new Set(list.filter(Boolean))];
};

export const isNotificationRelevantToRole = (notification, role) => {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) return true;
  if (PRIVILEGED_ROLES.has(normalizedRole)) return true;

  const metadata = notification?.metadata;
  const explicitRoles = extractExplicitRoles(metadata);
  if (explicitRoles.length > 0) {
    return explicitRoles.includes(normalizedRole);
  }

  const type = normalize(notification?.type);
  if (GENERIC_NOTIFICATION_TYPES.has(type)) return true;

  const text = buildTextBlob(
    notification?.title,
    notification?.message,
    notification?.module,
    notification?.category,
    notification?.type,
    metadata
  );

  const hintedRoles = detectHintedRoles(text);
  if (hintedRoles.length === 0) {
    // Keep neutral updates visible when no role signal exists.
    return true;
  }
  return hintedRoles.includes(normalizedRole);
};

export const isTicketRelevantToRole = (ticket, role) => {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) return true;
  if (PRIVILEGED_ROLES.has(normalizedRole)) return true;

  const assignedTo = normalize(ticket?.assignedTo || "");
  if (assignedTo && !assignedTo.includes("admin desk")) {
    const roleSignals = collectRoleSignals(normalizedRole);
    if (!hasSignal(assignedTo, roleSignals)) return false;
  }

  const text = buildTextBlob(
    ticket?.subject,
    ticket?.message,
    ticket?.category,
    ticket?.priority,
    ticket?.assignedTo
  );
  const hintedRoles = detectHintedRoles(text);
  if (hintedRoles.length === 0) return true;
  return hintedRoles.includes(normalizedRole);
};

export const filterAnnouncementsForRole = (announcements = [], role) =>
  announcements.filter((item) => isAnnouncementRelevantToRole(item, role));

export const filterNotificationsForRole = (notifications = [], role) =>
  notifications.filter((item) => isNotificationRelevantToRole(item, role));

export const filterTicketsForRole = (tickets = [], role) =>
  tickets.filter((item) => isTicketRelevantToRole(item, role));

