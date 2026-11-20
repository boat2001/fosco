import { toList, toNumber } from "./dashboard-data";

const SECONDARY_TO_METRIC = {
  "fully-paid": "fullyPaid",
  "more-than-half": "moreThanHalf",
  initiated: "initiated",
  "no-payment": "noPayment"
};

const toDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toTitleCase = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const normalizePaymentStatus = (status) => {
  const value = String(status || "").trim().toLowerCase();
  if (value === "completed" || value === "success") return "completed";
  if (value === "pending") return "pending";
  if (value === "failed") return "failed";
  return value || "pending";
};

export const buildDateWindow = (range = "month", customDates = null) => {
  const now = new Date();
  const end = new Date(now);

  if (range === "custom" && customDates?.start && customDates?.end) {
    const startDate = toDate(customDates.start);
    const endDate = toDate(customDates.end);
    if (startDate && endDate) {
      return { start: startDate, end: endDate };
    }
  }

  const start = new Date(now);
  if (range === "today") {
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }

  if (range === "week") {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }

  if (range === "semester") {
    start.setMonth(start.getMonth() - 5);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }

  if (range === "year") {
    start.setMonth(start.getMonth() - 11);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }

  start.setDate(start.getDate() - 29);
  start.setHours(0, 0, 0, 0);
  return { start, end };
};

const getPaymentDate = (item) =>
  toDate(item?.createdAt || item?.paidAt || item?.date || item?.updatedAt);

const isInWindow = (date, startDate, endDate) => {
  if (!date) return false;
  if (startDate && date < startDate) return false;
  if (endDate && date > endDate) return false;
  return true;
};

const filterCompletedPayments = (payments, startDate, endDate) =>
  toList(payments).filter((item) => {
    const status = normalizePaymentStatus(item?.status);
    if (status !== "completed") return false;
    return isInWindow(getPaymentDate(item), startDate, endDate);
  });

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
const dayKey = (date) => date.toISOString().slice(0, 10);
const hourKey = (date) => `${dayKey(date)}-${String(date.getHours()).padStart(2, "0")}`;

const createBuckets = ({ range, start, end }) => {
  const buckets = [];

  if (range === "today") {
    const base = new Date(start);
    for (let hour = 0; hour < 24; hour += 1) {
      const point = new Date(base);
      point.setHours(hour, 0, 0, 0);
      buckets.push({
        key: hourKey(point),
        label: point.toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit", hour12: false }),
        fullDate: point.toLocaleString("en-GH", {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        }),
        amount: 0,
        time: point.toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit", hour12: false })
      });
    }
    return buckets;
  }

  if (range === "semester" || range === "year") {
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    const stop = new Date(end.getFullYear(), end.getMonth(), 1);
    while (cursor <= stop) {
      buckets.push({
        key: monthKey(cursor),
        label: cursor.toLocaleDateString("en-GH", { month: "short" }),
        fullDate: cursor.toLocaleDateString("en-GH", { year: "numeric", month: "short" }),
        amount: 0
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return buckets;
  }

  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  const stop = new Date(end);
  stop.setHours(0, 0, 0, 0);

  while (cursor <= stop) {
    buckets.push({
      key: dayKey(cursor),
      label:
        range === "week"
          ? cursor.toLocaleDateString("en-GH", { weekday: "short" })
          : cursor.toLocaleDateString("en-GH", { month: "short", day: "2-digit" }),
      fullDate: cursor.toLocaleDateString("en-GH", {
        year: "numeric",
        month: "short",
        day: "2-digit"
      }),
      amount: 0
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return buckets;
};

const bucketKeyForPayment = (date, range) => {
  if (range === "today") return hourKey(date);
  if (range === "semester" || range === "year") return monthKey(date);
  return dayKey(date);
};

export const buildLineSeries = (payments, { range = "month", customDates = null } = {}) => {
  const normalizedRange = range === "day" ? "today" : range;
  const { start, end } = buildDateWindow(normalizedRange, customDates);
  const buckets = createBuckets({ range: normalizedRange, start, end });
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  filterCompletedPayments(payments, start, end).forEach((payment) => {
    const date = getPaymentDate(payment);
    if (!date) return;
    const key = bucketKeyForPayment(date, normalizedRange);
    const bucket = byKey.get(key);
    if (!bucket) return;
    bucket.amount += toNumber(payment.amount || payment.value || payment.total);
  });

  const safeBuckets = buckets.map((bucket) => ({ ...bucket, amount: Math.round(bucket.amount) }));
  const avgTarget =
    safeBuckets.length > 0
      ? Math.round(safeBuckets.reduce((sum, bucket) => sum + bucket.amount, 0) / safeBuckets.length)
      : 0;

  return safeBuckets.map((bucket, index) => {
    const previousAmount = index > 0 ? safeBuckets[index - 1].amount : 0;
    if (normalizedRange === "today") {
      return {
        time: bucket.time,
        fullDate: bucket.fullDate,
        fees: bucket.amount,
        previous: previousAmount,
        target: avgTarget
      };
    }
    return {
      date: bucket.label,
      fullDate: bucket.fullDate,
      fees: bucket.amount,
      previous: previousAmount,
      target: avgTarget
    };
  });
};

const resolveExpectedFeeTotal = (feeItems) =>
  toList(feeItems)
    .filter((item) => String(item?.status || "active").toLowerCase() === "active")
    .reduce((sum, item) => sum + toNumber(item?.amount), 0);

const resolveStudentCategory = (student, primaryCategory) => {
  if (primaryCategory === "gender") {
    const gender = toTitleCase(student?.gender);
    return gender || "Unknown";
  }
  if (primaryCategory === "hall") {
    return String(student?.hall || "Unknown").trim() || "Unknown";
  }
  if (primaryCategory === "level") {
    const level = String(student?.level || student?.year || "").trim();
    return level ? level.toUpperCase().startsWith("LEVEL") ? level : `Level ${level}` : "Unknown";
  }
  return "All Students";
};

const classifyPaymentBand = (paidAmount, expectedTotal) => {
  const paid = toNumber(paidAmount);
  const expected = toNumber(expectedTotal);

  if (paid <= 0) return "noPayment";
  if (expected <= 0) return "initiated";

  const ratio = paid / expected;
  if (ratio >= 1) return "fullyPaid";
  if (ratio > 0.5) return "moreThanHalf";
  return "initiated";
};

const applySecondaryFilter = (rows, secondaryCategory) => {
  const metric = SECONDARY_TO_METRIC[secondaryCategory];
  if (!metric) return rows;

  return rows.map((row) => {
    const count = toNumber(row[metric]);
    return {
      ...row,
      fullyPaid: metric === "fullyPaid" ? count : 0,
      moreThanHalf: metric === "moreThanHalf" ? count : 0,
      initiated: metric === "initiated" ? count : 0,
      noPayment: metric === "noPayment" ? count : 0,
      total: count
    };
  });
};

export const buildCategoryBreakdown = ({
  students,
  payments,
  feeItems,
  primaryCategory = "all",
  secondaryCategory = "all",
  startDate = null,
  endDate = null
} = {}) => {
  const studentsList = toList(students);
  if (studentsList.length === 0) return [];

  const completedPayments = filterCompletedPayments(payments, startDate, endDate);
  const paidByStudent = new Map();

  completedPayments.forEach((payment) => {
    const studentId = payment?.studentId || payment?.userId;
    if (!studentId) return;
    const amount = toNumber(payment?.amount || payment?.value || payment?.total);
    paidByStudent.set(studentId, (paidByStudent.get(studentId) || 0) + amount);
  });

  const expectedTotal = resolveExpectedFeeTotal(feeItems);
  const groups = new Map();

  studentsList.forEach((student) => {
    const category = resolveStudentCategory(student, primaryCategory);
    const paidAmount = toNumber(paidByStudent.get(student?.id));
    const band = classifyPaymentBand(paidAmount, expectedTotal);

    const current =
      groups.get(category) ||
      {
        category,
        fullyPaid: 0,
        moreThanHalf: 0,
        initiated: 0,
        noPayment: 0,
        total: 0,
        amountPaid: 0
      };

    current[band] += 1;
    current.total += 1;
    current.amountPaid += paidAmount;
    groups.set(category, current);
  });

  const rows = [...groups.values()]
    .map((row) => ({ ...row, amountPaid: Math.round(row.amountPaid) }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));

  return applySecondaryFilter(rows, secondaryCategory);
};

export const summarizeAnalytics = (lineData, barData) => {
  const totalFees = toList(lineData).reduce((sum, item) => sum + toNumber(item?.fees), 0);
  const totalStudents = toList(barData).reduce((sum, item) => sum + toNumber(item?.total), 0);
  const averagePayment = totalStudents > 0 ? Math.round(totalFees / totalStudents) : 0;

  return {
    totalFees,
    totalStudents,
    averagePayment
  };
};
