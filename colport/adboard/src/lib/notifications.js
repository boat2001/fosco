export const notificationSeed = [
  {
    id: "notif-001",
    title: "Budget approval pending",
    message: "Finance office submitted Q1 budget adjustments awaiting principal review.",
    module: "Finance",
    category: "Approval",
    priority: "high",
    read: false,
    createdAt: "2026-02-13T08:45:00.000Z",
  },
  {
    id: "notif-002",
    title: "System maintenance completed",
    message: "Server patching for admissions module has completed successfully.",
    module: "IT Office",
    category: "System",
    priority: "normal",
    read: true,
    createdAt: "2026-02-13T06:10:00.000Z",
  },
  {
    id: "notif-003",
    title: "New admissions file uploaded",
    message: "23 new applicant records were submitted for verification.",
    module: "Vice Principal",
    category: "Admissions",
    priority: "normal",
    read: false,
    createdAt: "2026-02-12T19:20:00.000Z",
  },
  {
    id: "notif-004",
    title: "Payroll variance detected",
    message: "A payroll entry exceeded expected limits and needs manual review.",
    module: "Accounts",
    category: "Alert",
    priority: "high",
    read: false,
    createdAt: "2026-02-12T14:05:00.000Z",
  },
  {
    id: "notif-005",
    title: "Staff onboarding reminder",
    message: "Three pending staff records require completion in Registry.",
    module: "Registry",
    category: "Reminder",
    priority: "normal",
    read: true,
    createdAt: "2026-02-11T09:10:00.000Z",
  },
  {
    id: "notif-006",
    title: "Weekly activity report ready",
    message: "A consolidated report is available for review in Analytics.",
    module: "General",
    category: "Report",
    priority: "low",
    read: false,
    createdAt: "2026-02-10T17:30:00.000Z",
  },
];

const isOtpNotification = (item) => String(item?.type || '').toLowerCase() === "auth_otp";

export const sortNotifications = (items = []) =>
  [...items]
    .filter((item) => !isOtpNotification(item))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const summarizeNotifications = (items = []) => {
  const total = items.length;
  const unread = items.filter((item) => !item.read).length;
  const read = total - unread;
  const highPriority = items.filter((item) => item.priority === "high").length;
  return { total, unread, read, highPriority };
};

export const formatRelativeNotificationTime = (isoDate) => {
  if (!isoDate) return "Just now";
  const now = new Date();
  const timestamp = new Date(isoDate);
  const diffMs = now.getTime() - timestamp.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return timestamp.toLocaleDateString();
};
