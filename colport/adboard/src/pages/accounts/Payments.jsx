import { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PiArrowLeft,
  PiArrowsClockwise,
  PiCalendarBlank,
  PiChatsCircle,
  PiCheckCircle,
  PiChartLine,
  PiClock,
  PiImageSquare,
  PiMagnifyingGlass,
  PiReceipt,
  PiRows,
  PiWarningCircle,
  PiX
} from 'react-icons/pi';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import '../MvpPages.css';
import './Payments.css';
import { api, safeRequest } from '../../lib/api';

const formatCurrency = (value) => `GHS ${Number(value || 0).toLocaleString(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}`;

const formatDateTime = (value) => {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';
  return parsed.toLocaleString();
};

const formatDateOnly = (value) => {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';
  return parsed.toLocaleDateString();
};

const isImageEvidence = (url) => /\.(png|jpe?g|webp|gif|bmp|svg)(\?.*)?$/i.test(String(url || ''));
const isDemoPaymentItem = (item) => String(item?.id || '').startsWith('demo-');

const resolveChannelLabel = (item) => {
  const raw = String(item?.channel || item?.channelLabel || '').trim().toLowerCase();
  if (!raw) return '-';
  if (raw.includes('bank')) return 'Bank';
  return 'Online';
};

const resolveReviewStatus = (item) => {
  const rawStatus = String(item?.status || '').trim();
  const normalizedChannel = resolveChannelLabel(item);

  if (normalizedChannel === 'Online' && rawStatus === 'UNDER_REVIEW') {
    return 'AUTO_VERIFIED';
  }

  if (rawStatus !== 'AUTO_VERIFIED') return rawStatus;
  return normalizedChannel === 'Online' ? 'AUTO_VERIFIED' : 'MANUAL_VERIFIED';
};

const LEVEL_TABLE_ORDER = ['Admitted', 'Level 200', 'Level 300', 'Level 400', 'Graduated'];

const resolveAcademicLevelLabel = (item) => {
  const studentStatus = String(item?.studentStatus || '').trim().toLowerCase();
  if (studentStatus === 'graduated') return 'Graduated';

  const normalizedLevel = normalizeLevelLabel(item?.studentLevel);
  if (normalizedLevel === 'Level 100') return 'Admitted';
  return normalizedLevel || '-';
};

const resolveLevelDisplay = (item) => {
  const normalizedLevel = normalizeLevelLabel(item?.studentLevel);
  if (normalizedLevel) return normalizedLevel;

  const studentStatus = String(item?.studentStatus || '').trim().toLowerCase();
  if (studentStatus === 'graduated') return 'Graduated';

  return '-';
};

const resolvePaymentStatusKey = (item) => {
  const total = toAmount(item?.invoiceTotalAmount);
  const paid = toAmount(item?.invoiceAmountPaidVerified);
  const outstandingValue = item?.invoiceOutstandingBalance;
  const outstanding = Number.isFinite(Number(outstandingValue))
    ? Number(outstandingValue)
    : total - paid;

  if (outstanding < 0 || paid > total) return 'previous_arrears';
  if (paid <= 0) return 'no_payment';
  if (total <= 0) return 'initiated';

  const ratio = paid / total;
  if (ratio >= 1) return 'fully_paid';
  if (ratio >= 0.71) return 'almost_done';
  if (ratio >= 0.51) return 'more_than_half';
  if (ratio >= 0.31) return 'almost_half';
  if (ratio >= 0.16) return 'more_than_start';
  return 'initiated';
};

const getPaymentSortValue = (item, key, rowNumber = 0) => {
  switch (key) {
    case 'no':
      return rowNumber;
    case 'name':
      return String(item.studentName || '').toLowerCase();
    case 'index':
      return String(item.studentIndex || '').toLowerCase();
    case 'amount':
      return toAmount(item.amount);
    case 'arrears':
      return toAmount(item.invoiceOutstandingBalance);
    case 'channel':
      return resolveChannelLabel(item).toLowerCase();
    case 'date':
      return getPaymentDate(item)?.getTime() || 0;
    case 'level': {
      const level = resolveAcademicLevelLabel(item);
      const orderIndex = LEVEL_TABLE_ORDER.indexOf(level);
      return orderIndex === -1 ? Number.MAX_SAFE_INTEGER : orderIndex;
    }
    case 'invoice':
      return String(item.invoiceCode || '').toLowerCase();
    case 'stage':
      return String(statusChip(resolveReviewStatus(item)).label || '').toLowerCase();
    default:
      return getPaymentDate(item)?.getTime() || 0;
  }
};

const getStudentSortValue = (row, key, rowNumber = 0) => {
  switch (key) {
    case 'no':
      return rowNumber;
    case 'name':
      return String(row.studentName || '').toLowerCase();
    case 'index':
      return String(row.studentIndex || '').toLowerCase();
    case 'level': {
      const level = resolveAcademicLevelLabel(row);
      const orderIndex = LEVEL_TABLE_ORDER.indexOf(level);
      return orderIndex === -1 ? Number.MAX_SAFE_INTEGER : orderIndex;
    }
    case 'hall':
      return String(row.studentHall || '').toLowerCase();
    case 'department':
      return String(row.studentDepartment || '').toLowerCase();
    case 'paid':
      return toAmount(row.invoiceAmountPaidVerified);
    case 'arrears':
      return toAmount(row.invoiceOutstandingBalance);
    case 'status':
      return String(
        PAYMENT_STATUS_FILTER_OPTIONS.find((option) => option.id === row.paymentStatusKey)?.label || row.paymentStatusKey || ''
      ).toLowerCase();
    case 'last_payment':
      return getPaymentDate(row.latestItem)?.getTime() || 0;
    default:
      return getPaymentDate(row.latestItem)?.getTime() || 0;
  }
};

const readOrDash = (value) => {
  if (value === null || value === undefined) return '-';
  const text = String(value).trim();
  return text ? text : '-';
};

const statusChip = (status) => {
  if (status === 'UNDER_REVIEW') return { label: 'UNDER REVIEW', tone: 'warning' };
  if (status === 'AUTO_VERIFIED') return { label: 'AUTO VERIFIED', tone: 'success' };
  if (status === 'MANUAL_VERIFIED') return { label: 'VERIFIED', tone: 'success' };
  if (status === 'REJECTED') return { label: 'REJECTED', tone: 'danger' };
  return { label: status || 'PENDING', tone: 'neutral' };
};

const paymentRowAccentClass = (item) => {
  const tone = statusChip(resolveReviewStatus(item)).tone;
  return tone ? `is-${tone}` : 'is-neutral';
};

const studentRowAccentClass = (item) => {
  const key = resolvePaymentStatusKey(item);

  if (key === 'fully_paid' || key === 'almost_done') return 'is-success';
  if (key === 'more_than_half' || key === 'almost_half' || key === 'more_than_start') return 'is-info';
  if (key === 'initiated') return 'is-warning';
  if (key === 'no_payment' || key === 'previous_arrears') return 'is-danger';
  return 'is-neutral';
};

const VERIFIED_STATUSES = new Set(['AUTO_VERIFIED', 'MANUAL_VERIFIED']);

const toAmount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const buildInvoiceProgressSnapshot = (records) => {
  const invoices = new Map();

  records.forEach((item) => {
    if (!item) return;

    const key = [
      item.invoiceCode || item.invoice,
      item.studentId,
      item.studentIndex,
      item.invoicePeriodLabel
    ]
      .filter(Boolean)
      .join('::') || item.id;

    const total = toAmount(item.invoiceTotalAmount);
    const paid = toAmount(item.invoiceAmountPaidVerified);
    const pending = toAmount(item.invoiceAmountPendingReview);
    const outstandingValue = item.invoiceOutstandingBalance;
    const outstanding = Number.isFinite(Number(outstandingValue))
      ? Number(outstandingValue)
      : total - paid;
    const timestamp = new Date(item.reviewedAt || item.submittedAt || item.updatedAt || 0).getTime();

    const nextRecord = {
      total,
      paid,
      pending,
      outstanding,
      timestamp: Number.isFinite(timestamp) ? timestamp : 0
    };

    const current = invoices.get(key);
    if (
      !current ||
      nextRecord.paid > current.paid ||
      (nextRecord.paid === current.paid && nextRecord.timestamp > current.timestamp)
    ) {
      invoices.set(key, nextRecord);
    }
  });

  const snapshot = {
    totalInvoices: invoices.size,
    totalDue: 0,
    totalPaid: 0,
    totalPending: 0,
    fullyPaid: 0,
    almostDone: 0,
    moreThanHalf: 0,
    almostHalf: 0,
    initiated: 0,
    moreThanStart: 0,
    noPayment: 0,
    previousArrears: 0
  };

  invoices.forEach(({ total, paid, pending, outstanding }) => {
    snapshot.totalDue += Math.max(total, 0);
    snapshot.totalPaid += Math.max(paid, 0);
    snapshot.totalPending += Math.max(pending, 0);

    if (outstanding < 0 || paid > total) {
      snapshot.previousArrears += 1;
    }

    if (paid <= 0) {
      snapshot.noPayment += 1;
      return;
    }

    if (total <= 0) {
      snapshot.initiated += 1;
      return;
    }

    const ratio = paid / total;

    if (ratio >= 1) {
      snapshot.fullyPaid += 1;
    } else if (ratio >= 0.71) {
      snapshot.almostDone += 1;
    } else if (ratio >= 0.51) {
      snapshot.moreThanHalf += 1;
    } else if (ratio >= 0.31) {
      snapshot.almostHalf += 1;
    } else if (ratio >= 0.16) {
      snapshot.moreThanStart += 1;
    } else {
      snapshot.initiated += 1;
    }
  });

  return snapshot;
};

const normalizeLevelLabel = (value) => {
  const raw = String(value || '').trim();
  if (!raw || raw.toLowerCase() === 'completed') return '';
  const match = raw.match(/(\d+)/);
  return match ? `Level ${match[1]}` : raw;
};

const PAYMENT_KPI_DEFINITIONS = [
  { id: 'fully_paid', label: 'Fully Paid (100%)', icon: <PiCheckCircle /> },
  { id: 'almost_done', label: 'Almost Done (71 to 99%)', icon: <PiCheckCircle /> },
  { id: 'more_than_half', label: 'More Than Half (51 to 70%)', icon: <PiChartLine /> },
  { id: 'almost_half', label: 'Almost Half (31 to 50%)', icon: <PiChartLine /> },
  { id: 'initiated', label: 'Initiated (1 to 15%)', icon: <PiClock /> },
  { id: 'more_than_start', label: 'More Than Start (16 to 30%)', icon: <PiClock /> },
  { id: 'no_payment', label: 'No Payment (0%)', icon: <PiWarningCircle /> },
  { id: 'previous_arrears', label: 'Previous Arrears (Negative)', icon: <PiWarningCircle /> }
];

const PAYMENT_STATUS_FILTER_OPTIONS = [
  { id: 'all', label: 'All payment status' },
  { id: 'fully_paid', label: 'Fully Paid' },
  { id: 'almost_done', label: 'Almost Done' },
  { id: 'more_than_half', label: 'More Than Half' },
  { id: 'almost_half', label: 'Almost Half' },
  { id: 'more_than_start', label: 'More Than Start' },
  { id: 'initiated', label: 'Initiated' },
  { id: 'no_payment', label: 'No Payment' },
  { id: 'previous_arrears', label: 'Previous Arrears' }
];

const PAYMENT_RECORD_STATUS_FILTER_OPTIONS = PAYMENT_STATUS_FILTER_OPTIONS.filter(
  (option) => option.id !== 'no_payment' && option.id !== 'previous_arrears'
);

const PAYMENT_CARD_KPI_OPTIONS = [
  ['fully_paid', 'almost_done'],
  ['more_than_half', 'almost_half'],
  ['initiated', 'more_than_start'],
  ['no_payment', 'previous_arrears']
];

const DEFAULT_PAYMENT_KPI_SELECTION = [
  'fully_paid',
  'more_than_half',
  'initiated',
  'no_payment'
];

const PAYMENT_VIEW_OPTIONS = [
  { id: 'recent', label: 'Recent Payments' },
  { id: 'all', label: 'All Payments' },
  { id: 'pending', label: 'Pending Verification' },
  { id: 'rejected', label: 'Rejected Payments' }
];

const PAYMENT_RANGE_OPTIONS = [
  { id: 'this_year', label: 'This Year' },
  { id: 'this_month', label: 'This Month' },
  { id: 'this_week', label: 'This Week' },
  { id: 'today', label: 'Today' }
];

const startOfDay = (date) => {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
};

const endOfDay = (date) => {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
};

const getWeekStart = (date) => {
  const next = startOfDay(date);
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + diff);
  return next;
};

const getRangeWindow = (range, now = new Date()) => {
  const todayStart = startOfDay(now);
  if (range === 'today') {
    return { start: todayStart, end: endOfDay(now) };
  }

  if (range === 'this_week') {
    const start = getWeekStart(now);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start, end: endOfDay(end) };
  }

  if (range === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: startOfDay(start), end: endOfDay(end) };
  }

  const start = new Date(now.getFullYear(), 0, 1);
  const end = new Date(now.getFullYear(), 11, 31);
  return { start: startOfDay(start), end: endOfDay(end) };
};

const getPaymentDate = (item) => {
  const parsed = new Date(item?.submittedAt || item?.reviewedAt || item?.updatedAt || 0);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const buildStepOptions = (range, now = new Date()) => {
  if (range === 'today') {
    const options = [{ id: 'all', label: 'Whole Day', matches: () => true }];
    for (let hour = 0; hour < 24; hour += 3) {
      const endHour = hour + 2;
      options.push({
        id: `block-${hour}`,
        label: `${String(hour).padStart(2, '0')}:00 - ${String(endHour).padStart(2, '0')}:59`,
        matches: (date) => date.getHours() >= hour && date.getHours() <= endHour
      });
    }
    return options;
  }

  if (range === 'this_week') {
    const start = getWeekStart(now);
    const options = [{ id: 'all', label: 'Whole Week', matches: () => true }];
    for (let index = 0; index < 7; index += 1) {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      const label = day.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
      options.push({
        id: `day-${index}`,
        label,
        matches: (date) => date.toDateString() === day.toDateString()
      });
    }
    return options;
  }

  if (range === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const options = [{ id: 'all', label: 'Whole Month', matches: () => true }];
    let cursor = new Date(start);
    let weekIndex = 1;

    while (cursor <= end) {
      const spanStart = new Date(cursor);
      const spanEnd = new Date(cursor);
      spanEnd.setDate(Math.min(cursor.getDate() + 6, end.getDate()));
      const startDay = spanStart.getDate();
      const endDay = spanEnd.getDate();
      options.push({
        id: `week-${weekIndex}`,
        label: `Week ${weekIndex} (${startDay}-${endDay})`,
        matches: (date) => date >= startOfDay(spanStart) && date <= endOfDay(spanEnd)
      });
      cursor.setDate(cursor.getDate() + 7);
      weekIndex += 1;
    }
    return options;
  }

  const options = [{ id: 'all', label: 'Whole Year', matches: () => true }];
  for (let month = 0; month < 12; month += 1) {
    const monthDate = new Date(now.getFullYear(), month, 1);
    options.push({
      id: `month-${month}`,
      label: monthDate.toLocaleDateString(undefined, { month: 'long' }),
      matches: (date) => date.getMonth() === month
    });
  }
  return options;
};

const renderPaymentCardTitle = (label) => {
  const match = String(label || '').match(/^(.*?)(\s*\([^)]*\))$/);
  if (!match) return label;

  const [, name, range] = match;
  return (
    <span className="payments-stat-title">
      <span className="payments-stat-title-name">{name.trim()}</span>
      <span className="payments-stat-title-range">{range.replace(/[()]/g, '').trim()}</span>
    </span>
  );
};

const DEMO_PAYMENT_ITEMS = [
  {
    id: 'demo-attempt-001',
    invoice: 'INV-CE-2026-0012',
    invoiceCode: 'INV-CE-2026-0012',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 1',
    invoiceTotalAmount: 3650,
    invoiceAmountPaidVerified: 2400,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 1250,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 2200 },
      { name: 'SRC Dues', amount: 150 },
      { name: 'ICT Levy', amount: 1300 }
    ],
    studentName: 'Kwame Mensah',
    studentId: 'demo-student-001',
    studentIndex: 'FSCE/PRI/24/1012',
    studentStatus: 'active',
    studentLevel: 'Level 200',
    studentHall: 'Aboabo',
    studentProgram: 'Primary Education',
    studentDepartment: 'Education',
    studentEmail: 'kwame.mensah@demo.edu.gh',
    studentPhone: '0240001122',
    studentGender: 'Male',
    amount: 1200,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-893110',
    submittedAt: '2026-02-11T09:20:00.000Z',
    reviewedAt: '2026-02-11T10:05:00.000Z',
    status: 'MANUAL_VERIFIED',
    statusLabel: 'VERIFIED',
    reviewReason: 'Amount confirmed from statement.',
    evidence: { fileUrl: '', reference: 'BK-893110' }
  },
  {
    id: 'demo-attempt-002',
    invoice: 'INV-CE-2026-0018',
    invoiceCode: 'INV-CE-2026-0018',
    invoiceStatus: 'PAID',
    invoicePeriodLabel: '2025/2026 Semester 1',
    invoiceTotalAmount: 4200,
    invoiceAmountPaidVerified: 4200,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 0,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 3600 },
      { name: 'Facility Fee', amount: 600 }
    ],
    studentName: 'Efua Owusu',
    studentId: 'demo-student-002',
    studentIndex: 'FSCE/PRI/24/1167',
    studentStatus: 'active',
    studentLevel: 'Level 100',
    studentHall: 'Essah',
    studentProgram: 'Primary Education',
    studentDepartment: 'Education',
    studentEmail: 'efua.owusu@demo.edu.gh',
    studentPhone: '0551223344',
    studentGender: 'Female',
    amount: 2200,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-220981',
    submittedAt: '2026-02-10T14:35:00.000Z',
    reviewedAt: '2026-02-10T14:36:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-220981' }
  },
  {
    id: 'demo-attempt-003',
    invoice: 'INV-CE-2026-0031',
    invoiceCode: 'INV-CE-2026-0031',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 1',
    invoiceTotalAmount: 3500,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 900,
    invoiceOutstandingBalance: 3500,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 2500 },
      { name: 'Library Fee', amount: 350 },
      { name: 'Clinical Fee', amount: 650 }
    ],
    studentName: 'Rashid Ibrahim',
    studentId: 'demo-student-003',
    studentIndex: 'FSCE/PRI/24/1321',
    studentStatus: 'active',
    studentLevel: 'Level 300',
    studentHall: 'Obiri',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'rashid.ibrahim@demo.edu.gh',
    studentPhone: '0209988776',
    studentGender: 'Male',
    amount: 900,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-778210',
    submittedAt: '2026-02-14T08:42:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BK-778210' }
  },
  {
    id: 'demo-attempt-004',
    invoice: 'INV-CE-2026-0049',
    invoiceCode: 'INV-CE-2026-0049',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3850,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 700,
    invoiceOutstandingBalance: 3850,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 3200 },
      { name: 'Utility Levy', amount: 650 }
    ],
    studentName: 'Abena Boateng',
    studentId: 'demo-student-004',
    studentIndex: 'FSCE/JHS/26/0771',
    studentStatus: 'admitted',
    studentLevel: 'Level 100',
    studentHall: 'Aboabo',
    studentProgram: 'JHS Education',
    studentDepartment: 'Languages',
    studentEmail: 'abena.boateng@demo.edu.gh',
    studentPhone: '0274455661',
    studentGender: 'Female',
    amount: 700,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-771200',
    submittedAt: '2026-02-15T12:15:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BK-771200' }
  },
  {
    id: 'demo-attempt-005',
    invoice: 'INV-CE-2024-0901',
    invoiceCode: 'INV-CE-2024-0901',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2023/2024 Semester 2',
    invoiceTotalAmount: 3000,
    invoiceAmountPaidVerified: 2100,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 900,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 2500 },
      { name: 'Exam Fee', amount: 500 }
    ],
    studentName: 'Kofi Addo',
    studentId: 'demo-student-005',
    studentIndex: 'FSCE/PRI/22/0710',
    studentStatus: 'graduated',
    studentLevel: 'Completed',
    studentHall: 'Off Campus',
    studentProgram: 'JHS Education',
    studentDepartment: 'Social Sciences',
    studentEmail: 'kofi.addo@demo.edu.gh',
    studentPhone: '0548877665',
    studentGender: 'Male',
    amount: 1100,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-009812',
    submittedAt: '2026-02-08T16:30:00.000Z',
    reviewedAt: '2026-02-08T16:31:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BAPI-009812' }
  },
  {
    id: 'demo-attempt-006',
    invoice: 'INV-CE-2026-0059',
    invoiceCode: 'INV-CE-2026-0059',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3900,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 3900,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'ICT Levy', amount: 500 },
      { name: 'SRC Dues', amount: 400 }
    ],
    studentName: 'Mavis Gyasi',
    studentId: 'demo-student-006',
    studentIndex: 'FSCE/PRI/25/0145',
    studentStatus: 'active',
    studentLevel: 'Level 100',
    studentHall: 'Essah',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'mavis.gyasi@demo.edu.gh',
    studentPhone: '0201122334',
    studentGender: 'Female',
    amount: 650,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-661100',
    submittedAt: '2026-02-13T19:10:00.000Z',
    reviewedAt: '2026-02-13T20:02:00.000Z',
    status: 'REJECTED',
    statusLabel: 'REJECTED',
    reviewReason: 'Amount mismatch with provider record.',
    evidence: { fileUrl: '', reference: 'BAPI-661100' }
  },
  {
    id: 'demo-attempt-007',
    invoice: 'INV-CE-2026-0068',
    invoiceCode: 'INV-CE-2026-0068',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4100,
    invoiceAmountPaidVerified: 1800,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 2300,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3200 },
      { name: 'Library Fee', amount: 300 },
      { name: 'Facility Fee', amount: 600 }
    ],
    studentName: 'Samuel Tetteh',
    studentId: 'demo-student-007',
    studentIndex: 'FSCE/PRI/23/0819',
    studentStatus: 'active',
    studentLevel: 'Level 400',
    studentHall: 'Aboabo',
    studentProgram: 'JHS Education',
    studentDepartment: 'Vocational',
    studentEmail: 'samuel.tetteh@demo.edu.gh',
    studentPhone: '0241112233',
    studentGender: 'Male',
    amount: 900,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-887210',
    submittedAt: '2026-03-03T11:18:00.000Z',
    reviewedAt: '2026-03-03T11:19:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-887210' }
  },
  {
    id: 'demo-attempt-008',
    invoice: 'INV-CE-2026-0072',
    invoiceCode: 'INV-CE-2026-0072',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3980,
    invoiceAmountPaidVerified: 1200,
    invoiceAmountPendingReview: 850,
    invoiceOutstandingBalance: 2780,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'ICT Levy', amount: 430 },
      { name: 'Medical Fee', amount: 550 }
    ],
    studentName: 'Gladys Asante',
    studentId: 'demo-student-008',
    studentIndex: 'FSCE/JHS/26/0814',
    studentStatus: 'admitted',
    studentLevel: 'Level 100',
    studentHall: 'Quayson',
    studentProgram: 'JHS Education',
    studentDepartment: 'Vocational',
    studentEmail: 'gladys.asante@demo.edu.gh',
    studentPhone: '0203344556',
    studentGender: 'Female',
    amount: 850,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-904332',
    submittedAt: '2026-03-12T09:04:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BK-904332' }
  },
  {
    id: 'demo-attempt-009',
    invoice: 'INV-CE-2026-0081',
    invoiceCode: 'INV-CE-2026-0081',
    invoiceStatus: 'PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3600,
    invoiceAmountPaidVerified: 3600,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 0,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'Exam Fee', amount: 600 }
    ],
    studentName: 'Daniela Koomson',
    studentId: 'demo-student-009',
    studentIndex: 'FSCE/PRI/24/1448',
    studentStatus: 'active',
    studentLevel: 'Level 200',
    studentHall: 'Obiri',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'daniela.koomson@demo.edu.gh',
    studentPhone: '0556677881',
    studentGender: 'Female',
    amount: 1800,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-774422',
    submittedAt: '2026-01-19T15:27:00.000Z',
    reviewedAt: '2026-01-19T15:28:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BAPI-774422' }
  },
  {
    id: 'demo-attempt-010',
    invoice: 'INV-CE-2026-0096',
    invoiceCode: 'INV-CE-2026-0096',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4320,
    invoiceAmountPaidVerified: 2100,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 2220,
    feeItemsCount: 4,
    feeItems: [
      { name: 'Tuition', amount: 3200 },
      { name: 'SRC Dues', amount: 170 },
      { name: 'Sports Levy', amount: 250 },
      { name: 'Facility Fee', amount: 700 }
    ],
    studentName: 'Nana Yeboah',
    studentId: 'demo-student-010',
    studentIndex: 'FSCE/PRI/23/0630',
    studentStatus: 'active',
    studentLevel: 'Level 400',
    studentHall: 'Off Campus',
    studentProgram: 'JHS Education',
    studentDepartment: 'Social Sciences',
    studentEmail: 'nana.yeboah@demo.edu.gh',
    studentPhone: '0249900112',
    studentGender: 'Male',
    amount: 700,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-661204',
    submittedAt: '2026-04-08T13:12:00.000Z',
    reviewedAt: '2026-04-08T14:01:00.000Z',
    status: 'MANUAL_VERIFIED',
    statusLabel: 'VERIFIED',
    reviewReason: 'Deposit slip matched to statement.',
    evidence: { fileUrl: '', reference: 'BK-661204' }
  },
  {
    id: 'demo-attempt-011',
    invoice: 'INV-CE-2025-1184',
    invoiceCode: 'INV-CE-2025-1184',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2024/2025 Semester 2',
    invoiceTotalAmount: 2800,
    invoiceAmountPaidVerified: 1600,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 1200,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 2300 },
      { name: 'Practicum Fee', amount: 500 }
    ],
    studentName: 'Priscilla Donkor',
    studentId: 'demo-student-011',
    studentIndex: 'FSCE/PRI/22/0429',
    studentStatus: 'graduated',
    studentLevel: 'Completed',
    studentHall: 'Off Campus',
    studentProgram: 'JHS Education',
    studentDepartment: 'Languages',
    studentEmail: 'priscilla.donkor@demo.edu.gh',
    studentPhone: '0504411223',
    studentGender: 'Female',
    amount: 800,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-540098',
    submittedAt: '2026-01-07T10:42:00.000Z',
    reviewedAt: '2026-01-07T10:44:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-540098' }
  },
  {
    id: 'demo-attempt-012',
    invoice: 'INV-CE-2026-0102',
    invoiceCode: 'INV-CE-2026-0102',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4050,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 600,
    invoiceOutstandingBalance: 4050,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3100 },
      { name: 'Utility Levy', amount: 350 },
      { name: 'Library Fee', amount: 600 }
    ],
    studentName: 'Isaac Ofori',
    studentId: 'demo-student-012',
    studentIndex: 'FSCE/PRI/24/1503',
    studentStatus: 'active',
    studentLevel: 'Level 300',
    studentHall: 'Essah',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'isaac.ofori@demo.edu.gh',
    studentPhone: '0277008811',
    studentGender: 'Male',
    amount: 600,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-225611',
    submittedAt: '2026-04-14T18:33:00.000Z',
    reviewedAt: '2026-04-14T19:04:00.000Z',
    status: 'REJECTED',
    statusLabel: 'REJECTED',
    reviewReason: 'Reference was already used for another payment.',
    evidence: { fileUrl: '', reference: 'BAPI-225611' }
  },
  {
    id: 'demo-attempt-013',
    invoice: 'INV-CE-2026-0108',
    invoiceCode: 'INV-CE-2026-0108',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3880,
    invoiceAmountPaidVerified: 1400,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 2480,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'Medical Fee', amount: 480 },
      { name: 'SRC Dues', amount: 400 }
    ],
    studentName: 'Michael Adjei',
    studentId: 'demo-student-013',
    studentIndex: 'FSCE/PRI/24/1520',
    studentStatus: 'active',
    studentLevel: 'Level 200',
    studentHall: 'Aboabo',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'michael.adjei@demo.edu.gh',
    studentPhone: '0241213141',
    studentGender: 'Male',
    amount: 700,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-661204',
    submittedAt: '2026-04-01T09:15:00.000Z',
    reviewedAt: '2026-04-01T09:16:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-661204' }
  },
  {
    id: 'demo-attempt-014',
    invoice: 'INV-CE-2026-0114',
    invoiceCode: 'INV-CE-2026-0114',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4150,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 950,
    invoiceOutstandingBalance: 4150,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3200 },
      { name: 'ICT Levy', amount: 450 },
      { name: 'Facility Fee', amount: 500 }
    ],
    studentName: 'Esi Badu',
    studentId: 'demo-student-014',
    studentIndex: 'FSCE/JHS/26/0932',
    studentStatus: 'admitted',
    studentLevel: 'Level 100',
    studentHall: 'Essah',
    studentProgram: 'JHS Education',
    studentDepartment: 'Creative Arts',
    studentEmail: 'esi.badu@demo.edu.gh',
    studentPhone: '0201230091',
    studentGender: 'Female',
    amount: 950,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-905101',
    submittedAt: '2026-03-27T10:48:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BK-905101' }
  },
  {
    id: 'demo-attempt-015',
    invoice: 'INV-CE-2026-0120',
    invoiceCode: 'INV-CE-2026-0120',
    invoiceStatus: 'PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3520,
    invoiceAmountPaidVerified: 3520,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 0,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'Exam Fee', amount: 520 }
    ],
    studentName: 'Josephine Annan',
    studentId: 'demo-student-015',
    studentIndex: 'FSCE/PRI/23/0750',
    studentStatus: 'active',
    studentLevel: 'Level 400',
    studentHall: 'Essah',
    studentProgram: 'JHS Education',
    studentDepartment: 'Languages',
    studentEmail: 'josephine.annan@demo.edu.gh',
    studentPhone: '0552233400',
    studentGender: 'Female',
    amount: 1720,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-330128',
    submittedAt: '2026-02-02T08:11:00.000Z',
    reviewedAt: '2026-02-02T08:12:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BAPI-330128' }
  },
  {
    id: 'demo-attempt-016',
    invoice: 'INV-CE-2026-0126',
    invoiceCode: 'INV-CE-2026-0126',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3960,
    invoiceAmountPaidVerified: 1100,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 2860,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3100 },
      { name: 'Library Fee', amount: 260 },
      { name: 'Sports Levy', amount: 600 }
    ],
    studentName: 'Emmanuel Sarpong',
    studentId: 'demo-student-016',
    studentIndex: 'FSCE/PRI/24/1211',
    studentStatus: 'active',
    studentLevel: 'Level 300',
    studentHall: 'Obiri',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'emmanuel.sarpong@demo.edu.gh',
    studentPhone: '0246654321',
    studentGender: 'Male',
    amount: 550,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-550821',
    submittedAt: '2026-03-18T15:22:00.000Z',
    reviewedAt: '2026-03-18T16:00:00.000Z',
    status: 'MANUAL_VERIFIED',
    statusLabel: 'VERIFIED',
    reviewReason: 'Receipt cross-checked.',
    evidence: { fileUrl: '', reference: 'BK-550821' }
  },
  {
    id: 'demo-attempt-017',
    invoice: 'INV-CE-2026-0131',
    invoiceCode: 'INV-CE-2026-0131',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3720,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 720,
    invoiceOutstandingBalance: 3720,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'Facility Fee', amount: 720 }
    ],
    studentName: 'Patience Aidoo',
    studentId: 'demo-student-017',
    studentIndex: 'FSCE/JHS/26/1017',
    studentStatus: 'admitted',
    studentLevel: 'Level 100',
    studentHall: 'Aboabo',
    studentProgram: 'JHS Education',
    studentDepartment: 'Creative Arts',
    studentEmail: 'patience.aidoo@demo.edu.gh',
    studentPhone: '0277712003',
    studentGender: 'Female',
    amount: 720,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-713902',
    submittedAt: '2026-04-11T07:54:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-713902' }
  },
  {
    id: 'demo-attempt-018',
    invoice: 'INV-CE-2025-1203',
    invoiceCode: 'INV-CE-2025-1203',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2024/2025 Semester 2',
    invoiceTotalAmount: 2950,
    invoiceAmountPaidVerified: 1800,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 1150,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 2400 },
      { name: 'Teaching Practice', amount: 550 }
    ],
    studentName: 'Augustine Kyeremeh',
    studentId: 'demo-student-018',
    studentIndex: 'FSCE/PRI/22/0312',
    studentStatus: 'graduated',
    studentLevel: 'Completed',
    studentHall: 'Off Campus',
    studentProgram: 'Primary Education',
    studentDepartment: 'Education',
    studentEmail: 'augustine.kyeremeh@demo.edu.gh',
    studentPhone: '0248900765',
    studentGender: 'Male',
    amount: 600,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-459002',
    submittedAt: '2026-02-21T12:08:00.000Z',
    reviewedAt: '2026-02-21T12:09:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BAPI-459002' }
  },
  {
    id: 'demo-attempt-019',
    invoice: 'INV-CE-2026-0138',
    invoiceCode: 'INV-CE-2026-0138',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4180,
    invoiceAmountPaidVerified: 1300,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 2880,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3250 },
      { name: 'Medical Fee', amount: 330 },
      { name: 'Utility Levy', amount: 600 }
    ],
    studentName: 'Linda Opoku',
    studentId: 'demo-student-019',
    studentIndex: 'FSCE/PRI/24/1601',
    studentStatus: 'active',
    studentLevel: 'Level 200',
    studentHall: 'Essah',
    studentProgram: 'JHS Education',
    studentDepartment: 'Vocational',
    studentEmail: 'linda.opoku@demo.edu.gh',
    studentPhone: '0500987123',
    studentGender: 'Female',
    amount: 650,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-118390',
    submittedAt: '2026-03-29T13:20:00.000Z',
    reviewedAt: '2026-03-29T14:02:00.000Z',
    status: 'MANUAL_VERIFIED',
    statusLabel: 'VERIFIED',
    reviewReason: 'Stamped slip confirmed.',
    evidence: { fileUrl: '', reference: 'BK-118390' }
  },
  {
    id: 'demo-attempt-020',
    invoice: 'INV-CE-2026-0142',
    invoiceCode: 'INV-CE-2026-0142',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4010,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 500,
    invoiceOutstandingBalance: 4010,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3120 },
      { name: 'Library Fee', amount: 290 },
      { name: 'ICT Levy', amount: 600 }
    ],
    studentName: 'Kweku Larbi',
    studentId: 'demo-student-020',
    studentIndex: 'FSCE/PRI/23/0911',
    studentStatus: 'active',
    studentLevel: 'Level 400',
    studentHall: 'Aboabo',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'kweku.larbi@demo.edu.gh',
    studentPhone: '0543219980',
    studentGender: 'Male',
    amount: 500,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-100781',
    submittedAt: '2026-04-05T16:05:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BAPI-100781' }
  },
  {
    id: 'demo-attempt-021',
    invoice: 'INV-CE-2026-0149',
    invoiceCode: 'INV-CE-2026-0149',
    invoiceStatus: 'PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3480,
    invoiceAmountPaidVerified: 3480,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 0,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 2900 },
      { name: 'Exam Fee', amount: 580 }
    ],
    studentName: 'Afi Nyarko',
    studentId: 'demo-student-021',
    studentIndex: 'FSCE/PRI/24/1664',
    studentStatus: 'active',
    studentLevel: 'Level 200',
    studentHall: 'Quayson',
    studentProgram: 'JHS Education',
    studentDepartment: 'Languages',
    studentEmail: 'afi.nyarko@demo.edu.gh',
    studentPhone: '0245571220',
    studentGender: 'Female',
    amount: 1680,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-991024',
    submittedAt: '2026-01-25T11:40:00.000Z',
    reviewedAt: '2026-01-25T11:41:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-991024' }
  },
  {
    id: 'demo-attempt-022',
    invoice: 'INV-CE-2026-0153',
    invoiceCode: 'INV-CE-2026-0153',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3890,
    invoiceAmountPaidVerified: 900,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 2990,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'Utility Levy', amount: 290 },
      { name: 'Sports Levy', amount: 600 }
    ],
    studentName: 'Felix Osei',
    studentId: 'demo-student-022',
    studentIndex: 'FSCE/PRI/24/1700',
    studentStatus: 'active',
    studentLevel: 'Level 300',
    studentHall: 'Obiri',
    studentProgram: 'JHS Education',
    studentDepartment: 'Vocational',
    studentEmail: 'felix.osei@demo.edu.gh',
    studentPhone: '0208700124',
    studentGender: 'Male',
    amount: 450,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-228731',
    submittedAt: '2026-03-06T08:50:00.000Z',
    reviewedAt: '2026-03-06T09:37:00.000Z',
    status: 'MANUAL_VERIFIED',
    statusLabel: 'VERIFIED',
    reviewReason: 'Ledger updated.',
    evidence: { fileUrl: '', reference: 'BK-228731' }
  },
  {
    id: 'demo-attempt-023',
    invoice: 'INV-CE-2026-0158',
    invoiceCode: 'INV-CE-2026-0158',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4230,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 780,
    invoiceOutstandingBalance: 4230,
    feeItemsCount: 4,
    feeItems: [
      { name: 'Tuition', amount: 3300 },
      { name: 'Medical Fee', amount: 330 },
      { name: 'ICT Levy', amount: 300 },
      { name: 'SRC Dues', amount: 300 }
    ],
    studentName: 'Martha Biney',
    studentId: 'demo-student-023',
    studentIndex: 'FSCE/JHS/26/1119',
    studentStatus: 'admitted',
    studentLevel: 'Level 100',
    studentHall: 'Obiri',
    studentProgram: 'JHS Education',
    studentDepartment: 'Vocational',
    studentEmail: 'martha.biney@demo.edu.gh',
    studentPhone: '0248881230',
    studentGender: 'Female',
    amount: 780,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-330921',
    submittedAt: '2026-04-15T09:05:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BK-330921' }
  },
  {
    id: 'demo-attempt-024',
    invoice: 'INV-CE-2025-1220',
    invoiceCode: 'INV-CE-2025-1220',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2024/2025 Semester 2',
    invoiceTotalAmount: 3100,
    invoiceAmountPaidVerified: 1700,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 1400,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 2500 },
      { name: 'Project Fee', amount: 600 }
    ],
    studentName: 'Richard Manu',
    studentId: 'demo-student-024',
    studentIndex: 'FSCE/PRI/22/0615',
    studentStatus: 'graduated',
    studentLevel: 'Completed',
    studentHall: 'Off Campus',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'richard.manu@demo.edu.gh',
    studentPhone: '0200987612',
    studentGender: 'Male',
    amount: 850,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-449281',
    submittedAt: '2026-02-09T17:22:00.000Z',
    reviewedAt: '2026-02-09T17:23:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-449281' }
  },
  {
    id: 'demo-attempt-025',
    invoice: 'INV-CE-2026-0164',
    invoiceCode: 'INV-CE-2026-0164',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3940,
    invoiceAmountPaidVerified: 1600,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 2340,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3050 },
      { name: 'ICT Levy', amount: 340 },
      { name: 'Facility Fee', amount: 550 }
    ],
    studentName: 'Cynthia Gyan',
    studentId: 'demo-student-025',
    studentIndex: 'FSCE/PRI/23/0840',
    studentStatus: 'active',
    studentLevel: 'Level 400',
    studentHall: 'Essah',
    studentProgram: 'JHS Education',
    studentDepartment: 'Social Sciences',
    studentEmail: 'cynthia.gyan@demo.edu.gh',
    studentPhone: '0271100223',
    studentGender: 'Female',
    amount: 800,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-771934',
    submittedAt: '2026-03-21T14:14:00.000Z',
    reviewedAt: '2026-03-21T14:15:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BAPI-771934' }
  },
  {
    id: 'demo-attempt-026',
    invoice: 'INV-CE-2026-0171',
    invoiceCode: 'INV-CE-2026-0171',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3860,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 430,
    invoiceOutstandingBalance: 3860,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3000 },
      { name: 'Sports Levy', amount: 260 },
      { name: 'Library Fee', amount: 600 }
    ],
    studentName: 'Yaw Frimpong',
    studentId: 'demo-student-026',
    studentIndex: 'FSCE/PRI/24/1735',
    studentStatus: 'active',
    studentLevel: 'Level 200',
    studentHall: 'Aboabo',
    studentProgram: 'JHS Education',
    studentDepartment: 'Creative Arts',
    studentEmail: 'yaw.frimpong@demo.edu.gh',
    studentPhone: '0548112011',
    studentGender: 'Male',
    amount: 430,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-602341',
    submittedAt: '2026-04-16T18:27:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BAPI-602341' }
  },
  {
    id: 'demo-attempt-027',
    invoice: 'INV-CE-2026-0179',
    invoiceCode: 'INV-CE-2026-0179',
    invoiceStatus: 'PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 3650,
    invoiceAmountPaidVerified: 3650,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 0,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 3100 },
      { name: 'Facility Fee', amount: 550 }
    ],
    studentName: 'Vida Owusu',
    studentId: 'demo-student-027',
    studentIndex: 'FSCE/PRI/24/1760',
    studentStatus: 'active',
    studentLevel: 'Level 300',
    studentHall: 'Obiri',
    studentProgram: 'JHS Education',
    studentDepartment: 'Vocational',
    studentEmail: 'vida.owusu@demo.edu.gh',
    studentPhone: '0209114400',
    studentGender: 'Female',
    amount: 1750,
    channel: 'PAYSTACK',
    channelLabel: 'Paystack',
    channelMode: 'ONLINE',
    reference: 'PST-880311',
    submittedAt: '2026-03-10T12:32:00.000Z',
    reviewedAt: '2026-03-10T12:33:00.000Z',
    status: 'AUTO_VERIFIED',
    statusLabel: 'AUTO VERIFIED',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'PST-880311' }
  },
  {
    id: 'demo-attempt-028',
    invoice: 'INV-CE-2025-1234',
    invoiceCode: 'INV-CE-2025-1234',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2024/2025 Semester 2',
    invoiceTotalAmount: 2870,
    invoiceAmountPaidVerified: 1200,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 1670,
    feeItemsCount: 2,
    feeItems: [
      { name: 'Tuition', amount: 2300 },
      { name: 'Project Fee', amount: 570 }
    ],
    studentName: 'Beatrice Nti',
    studentId: 'demo-student-028',
    studentIndex: 'FSCE/PRI/22/0541',
    studentStatus: 'graduated',
    studentLevel: 'Completed',
    studentHall: 'Off Campus',
    studentProgram: 'JHS Education',
    studentDepartment: 'Vocational',
    studentEmail: 'beatrice.nti@demo.edu.gh',
    studentPhone: '0273344551',
    studentGender: 'Female',
    amount: 600,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-771512',
    submittedAt: '2026-01-15T09:58:00.000Z',
    reviewedAt: '2026-01-15T10:21:00.000Z',
    status: 'MANUAL_VERIFIED',
    statusLabel: 'VERIFIED',
    reviewReason: 'Slip accepted.',
    evidence: { fileUrl: '', reference: 'BK-771512' }
  },
  {
    id: 'demo-attempt-029',
    invoice: 'INV-CE-2026-0186',
    invoiceCode: 'INV-CE-2026-0186',
    invoiceStatus: 'UNPAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4170,
    invoiceAmountPaidVerified: 0,
    invoiceAmountPendingReview: 880,
    invoiceOutstandingBalance: 4170,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3250 },
      { name: 'Medical Fee', amount: 320 },
      { name: 'ICT Levy', amount: 600 }
    ],
    studentName: 'Rita Mensima',
    studentId: 'demo-student-029',
    studentIndex: 'FSCE/JHS/26/1188',
    studentStatus: 'admitted',
    studentLevel: 'Level 100',
    studentHall: 'Quayson',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'rita.mensima@demo.edu.gh',
    studentPhone: '0244410090',
    studentGender: 'Female',
    amount: 880,
    channel: 'BANK_TELLER',
    channelLabel: 'Bank Teller',
    channelMode: 'MANUAL',
    reference: 'BK-991204',
    submittedAt: '2026-04-17T08:18:00.000Z',
    reviewedAt: '',
    status: 'UNDER_REVIEW',
    statusLabel: 'UNDER REVIEW',
    reviewReason: '',
    evidence: { fileUrl: '', reference: 'BK-991204' }
  },
  {
    id: 'demo-attempt-030',
    invoice: 'INV-CE-2026-0192',
    invoiceCode: 'INV-CE-2026-0192',
    invoiceStatus: 'PARTIALLY_PAID',
    invoicePeriodLabel: '2025/2026 Semester 2',
    invoiceTotalAmount: 4020,
    invoiceAmountPaidVerified: 700,
    invoiceAmountPendingReview: 0,
    invoiceOutstandingBalance: 3320,
    feeItemsCount: 3,
    feeItems: [
      { name: 'Tuition', amount: 3150 },
      { name: 'Library Fee', amount: 270 },
      { name: 'Facility Fee', amount: 600 }
    ],
    studentName: 'Kojo Ansah',
    studentId: 'demo-student-030',
    studentIndex: 'FSCE/PRI/23/0991',
    studentStatus: 'active',
    studentLevel: 'Level 400',
    studentHall: 'Off Campus',
    studentProgram: 'Primary Education',
    studentDepartment: 'Science',
    studentEmail: 'kojo.ansah@demo.edu.gh',
    studentPhone: '0207001129',
    studentGender: 'Male',
    amount: 700,
    channel: 'BANK_API',
    channelLabel: 'Bank API',
    channelMode: 'AUTO',
    reference: 'BAPI-119872',
    submittedAt: '2026-03-31T18:45:00.000Z',
    reviewedAt: '2026-03-31T19:02:00.000Z',
    status: 'REJECTED',
    statusLabel: 'REJECTED',
    reviewReason: 'Provider callback failed reconciliation.',
    evidence: { fileUrl: '', reference: 'BAPI-119872' }
  }
];

export default function Payments() {
  const [viewMode, setViewMode] = useState('recent');
  const [overviewItems, setOverviewItems] = useState([]);
  const [, setSummary] = useState(null);
  const [timeRange, setTimeRange] = useState('this_year');
  const [timeStep, setTimeStep] = useState('all');
  const [studentTimeRange, setStudentTimeRange] = useState('this_year');
  const [studentTimeStep, setStudentTimeStep] = useState('all');
  const [openControlMenu, setOpenControlMenu] = useState(null);
  const [query, setQuery] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [hallFilter, setHallFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
  const [studentQuery, setStudentQuery] = useState('');
  const [studentPaymentStatusFilter, setStudentPaymentStatusFilter] = useState('all');
  const [studentLevelFilter, setStudentLevelFilter] = useState('all');
  const [studentHallFilter, setStudentHallFilter] = useState('all');
  const [studentDepartmentFilter, setStudentDepartmentFilter] = useState('all');
  const [studentGenderFilter, setStudentGenderFilter] = useState('all');
  const [studentSortConfig, setStudentSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [hasUserSortedPayments, setHasUserSortedPayments] = useState(false);
  const [hasUserSortedStudents, setHasUserSortedStudents] = useState(false);
  const [isOverviewLoading, setIsOverviewLoading] = useState(true);
  const [isOverviewRefreshing, setIsOverviewRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingPopup, setPendingPopup] = useState('');
  const [, setLastPendingCount] = useState(null);
  const [detailsItem, setDetailsItem] = useState(null);
  const [studentDetailsItem, setStudentDetailsItem] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailModalView, setDetailModalView] = useState('details');
  const [reviewDecision, setReviewDecision] = useState('verify');
  const [verifyConfirmed, setVerifyConfirmed] = useState(false);
  const [reviewNote, setReviewNote] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [selectedKpis, setSelectedKpis] = useState(DEFAULT_PAYMENT_KPI_SELECTION);
  const [openMenuSlot, setOpenMenuSlot] = useState(null);
  const overviewRequestRef = useRef(0);
  const hasOverviewLoadedRef = useRef(false);
  const navigate = useNavigate();

  const loadOverviewData = useCallback(async () => {
    const requestId = overviewRequestRef.current + 1;
    overviewRequestRef.current = requestId;
    const backgroundRefresh = hasOverviewLoadedRef.current;

    if (backgroundRefresh) {
      setIsOverviewRefreshing(true);
    } else {
      setIsOverviewLoading(true);
    }

    const [summaryRes, collectedRes, pendingRes, rejectedRes] = await Promise.all([
      safeRequest(() => api.get('/admin/payments/summary')),
      safeRequest(() => api.get('/admin/payments/collected')),
      safeRequest(() => api.get('/admin/payments/pending')),
      safeRequest(() => api.get('/admin/payments/rejected'))
    ]);

    if (overviewRequestRef.current !== requestId) return;

    if (summaryRes.data) {
      setSummary(summaryRes.data);
      const nextPendingCount = Number(summaryRes.data.pendingUnderReviewCount || 0);
      setLastPendingCount((prev) => {
        if (prev !== null && nextPendingCount > prev) {
          setPendingPopup('New payment pending verification');
        }
        return nextPendingCount;
      });
    }

    const listSets = [collectedRes.data?.items, pendingRes.data?.items, rejectedRes.data?.items];
    const hasCompletePayload = listSets.every(Array.isArray);
    const mergedItems = hasCompletePayload ? listSets.flat() : [];
    setOverviewItems(mergedItems.length > 0 ? mergedItems : DEMO_PAYMENT_ITEMS);
    setError('');
    hasOverviewLoadedRef.current = true;

    if (backgroundRefresh) {
      setIsOverviewRefreshing(false);
    } else {
      setIsOverviewLoading(false);
    }
  }, []);

  const progressSnapshot = useMemo(
    () => buildInvoiceProgressSnapshot(overviewItems),
    [overviewItems]
  );

  const timeStepOptions = useMemo(
    () => buildStepOptions(timeRange, new Date()),
    [timeRange]
  );

  const studentTimeStepOptions = useMemo(
    () => buildStepOptions(studentTimeRange, new Date()),
    [studentTimeRange]
  );

  const selectedViewOption = useMemo(
    () => PAYMENT_VIEW_OPTIONS.find((item) => item.id === viewMode) || PAYMENT_VIEW_OPTIONS[2],
    [viewMode]
  );

  const selectedRangeOption = useMemo(
    () => PAYMENT_RANGE_OPTIONS.find((item) => item.id === timeRange) || PAYMENT_RANGE_OPTIONS[2],
    [timeRange]
  );

  const selectedStudentRangeOption = useMemo(
    () => PAYMENT_RANGE_OPTIONS.find((item) => item.id === studentTimeRange) || PAYMENT_RANGE_OPTIONS[2],
    [studentTimeRange]
  );

  const selectedTimeStepOption = useMemo(
    () => timeStepOptions.find((item) => item.id === timeStep) || timeStepOptions[0],
    [timeStep, timeStepOptions]
  );

  const selectedStudentTimeStepOption = useMemo(
    () => studentTimeStepOptions.find((item) => item.id === studentTimeStep) || studentTimeStepOptions[0],
    [studentTimeStep, studentTimeStepOptions]
  );

  const rangeFilteredItems = useMemo(() => {
    const { start, end } = getRangeWindow(timeRange, new Date());
    return overviewItems.filter((item) => {
      const date = getPaymentDate(item);
      return date && date >= start && date <= end;
    });
  }, [overviewItems, timeRange]);

  const studentRangeFilteredItems = useMemo(() => {
    const { start, end } = getRangeWindow(studentTimeRange, new Date());
    return overviewItems.filter((item) => {
      const date = getPaymentDate(item);
      return date && date >= start && date <= end;
    });
  }, [overviewItems, studentTimeRange]);

  const tableScopeItems = useMemo(() => {
    let rows = [...rangeFilteredItems];

    if (viewMode === 'pending') {
      rows = rows.filter((item) => resolveReviewStatus(item) === 'UNDER_REVIEW');
    } else if (viewMode === 'rejected') {
      rows = rows.filter((item) => resolveReviewStatus(item) === 'REJECTED');
    }

    if (selectedTimeStepOption && selectedTimeStepOption.id !== 'all') {
      rows = rows.filter((item) => {
        const date = getPaymentDate(item);
        return date ? selectedTimeStepOption.matches(date) : false;
      });
    }

    rows.sort((left, right) => {
      const leftTime = getPaymentDate(left)?.getTime() || 0;
      const rightTime = getPaymentDate(right)?.getTime() || 0;
      return rightTime - leftTime;
    });

    if (viewMode === 'recent') {
      rows = rows.slice(0, 20);
    }

    return rows;
  }, [rangeFilteredItems, selectedTimeStepOption, viewMode]);

  const viewFilteredItems = useMemo(() => {
    let rows = [...tableScopeItems];

    const normalizedSearch = String(query || '').trim().toLowerCase();
    if (normalizedSearch) {
      rows = rows.filter((item) => {
        const payload = `${item.invoiceCode} ${item.studentName} ${item.studentIndex} ${item.reference}`.toLowerCase();
        return payload.includes(normalizedSearch);
      });
    }

    if (paymentStatusFilter && paymentStatusFilter !== 'all') {
      rows = rows.filter((item) => resolvePaymentStatusKey(item) === paymentStatusFilter);
    }

    if (levelFilter && levelFilter !== 'all') {
      rows = rows.filter((item) => resolveAcademicLevelLabel(item) === levelFilter);
    }

    if (hallFilter && hallFilter !== 'all') {
      const normalizedHall = hallFilter.toLowerCase();
      rows = rows.filter((item) => String(item.studentHall || '').toLowerCase().includes(normalizedHall));
    }

    if (departmentFilter && departmentFilter !== 'all') {
      const normalizedDepartment = departmentFilter.toLowerCase();
      rows = rows.filter((item) => String(item.studentDepartment || '').toLowerCase().includes(normalizedDepartment));
    }

    if (genderFilter && genderFilter !== 'all') {
      const normalizedGender = genderFilter.toLowerCase();
      rows = rows.filter((item) => String(item.studentGender || '').toLowerCase() === normalizedGender);
    }

    return rows;
  }, [
    departmentFilter,
    genderFilter,
    hallFilter,
    levelFilter,
    paymentStatusFilter,
    query,
    tableScopeItems
  ]);

  const levelOptions = useMemo(() => {
    const values = tableScopeItems
      .map((item) => resolveAcademicLevelLabel(item))
      .filter(Boolean);
    const normalized = new Set(values);
    ['Admitted', 'Level 200', 'Level 300', 'Level 400', 'Graduated'].forEach((level) => normalized.add(level));
    const order = ['Admitted', 'Level 200', 'Level 300', 'Level 400', 'Graduated'];
    return Array.from(normalized).sort((left, right) => order.indexOf(left) - order.indexOf(right));
  }, [tableScopeItems]);

  const hallOptions = useMemo(() => {
    const values = tableScopeItems
      .map((item) => String(item.studentHall || '').trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
  }, [tableScopeItems]);

  const departmentOptions = useMemo(() => {
    const values = tableScopeItems
      .map((item) => String(item.studentDepartment || '').trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
  }, [tableScopeItems]);

  const genderOptions = useMemo(() => {
    const values = tableScopeItems
      .map((item) => String(item.studentGender || '').trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
  }, [tableScopeItems]);

  const studentScopeRows = useMemo(() => {
    let rows = [...studentRangeFilteredItems];

    if (selectedStudentTimeStepOption && selectedStudentTimeStepOption.id !== 'all') {
      rows = rows.filter((item) => {
        const date = getPaymentDate(item);
        return date ? selectedStudentTimeStepOption.matches(date) : false;
      });
    }

    const studentsByKey = new Map();

    rows.forEach((item) => {
      const key = item.studentId || item.studentIndex || item.studentName || item.id;
      const timestamp = getPaymentDate(item)?.getTime() || 0;
      const current = studentsByKey.get(key);

      if (!current || timestamp >= current.latestTimestamp) {
        studentsByKey.set(key, {
          ...item,
          latestItem: item,
          latestTimestamp: timestamp,
          paymentStatusKey: resolvePaymentStatusKey(item)
        });
      }
    });

    return Array.from(studentsByKey.values()).sort((left, right) => right.latestTimestamp - left.latestTimestamp);
  }, [selectedStudentTimeStepOption, studentRangeFilteredItems]);

  const studentLevelOptions = useMemo(() => {
    const values = studentScopeRows.map((item) => resolveAcademicLevelLabel(item)).filter(Boolean);
    const normalized = new Set(values);
    ['Admitted', 'Level 200', 'Level 300', 'Level 400', 'Graduated'].forEach((level) => normalized.add(level));
    const order = ['Admitted', 'Level 200', 'Level 300', 'Level 400', 'Graduated'];
    return Array.from(normalized).sort((left, right) => order.indexOf(left) - order.indexOf(right));
  }, [studentScopeRows]);

  const studentHallOptions = useMemo(() => {
    const values = studentScopeRows
      .map((item) => String(item.studentHall || '').trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
  }, [studentScopeRows]);

  const studentDepartmentOptions = useMemo(() => {
    const values = studentScopeRows
      .map((item) => String(item.studentDepartment || '').trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
  }, [studentScopeRows]);

  const studentGenderOptions = useMemo(() => {
    const values = studentScopeRows
      .map((item) => String(item.studentGender || '').trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
  }, [studentScopeRows]);

  const filteredStudentRows = useMemo(() => {
    let rows = [...studentScopeRows];

    const normalizedSearch = String(studentQuery || '').trim().toLowerCase();
    if (normalizedSearch) {
      rows = rows.filter((item) => {
        const payload = `${item.studentName} ${item.studentIndex} ${item.studentDepartment} ${item.studentHall}`.toLowerCase();
        return payload.includes(normalizedSearch);
      });
    }

    if (studentPaymentStatusFilter && studentPaymentStatusFilter !== 'all') {
      rows = rows.filter((item) => item.paymentStatusKey === studentPaymentStatusFilter);
    }

    if (studentLevelFilter && studentLevelFilter !== 'all') {
      rows = rows.filter((item) => resolveAcademicLevelLabel(item) === studentLevelFilter);
    }

    if (studentHallFilter && studentHallFilter !== 'all') {
      const normalizedHall = studentHallFilter.toLowerCase();
      rows = rows.filter((item) => String(item.studentHall || '').toLowerCase().includes(normalizedHall));
    }

    if (studentDepartmentFilter && studentDepartmentFilter !== 'all') {
      const normalizedDepartment = studentDepartmentFilter.toLowerCase();
      rows = rows.filter((item) => String(item.studentDepartment || '').toLowerCase().includes(normalizedDepartment));
    }

    if (studentGenderFilter && studentGenderFilter !== 'all') {
      const normalizedGender = studentGenderFilter.toLowerCase();
      rows = rows.filter((item) => String(item.studentGender || '').toLowerCase() === normalizedGender);
    }

    return rows;
  }, [
    studentDepartmentFilter,
    studentGenderFilter,
    studentHallFilter,
    studentLevelFilter,
    studentPaymentStatusFilter,
    studentQuery,
    studentScopeRows
  ]);

  const filteredStudentCount = useMemo(() => {
    const keys = new Set(
      viewFilteredItems.map((item) => item.studentId || item.studentIndex || item.studentName).filter(Boolean)
    );
    return keys.size;
  }, [viewFilteredItems]);

  const totalPaymentStudentCount = useMemo(() => {
    const keys = new Set(
      overviewItems.map((item) => item.studentId || item.studentIndex || item.studentName).filter(Boolean)
    );
    return keys.size;
  }, [overviewItems]);

  const filteredAmountTotal = useMemo(
    () => viewFilteredItems.reduce((sum, item) => sum + toAmount(item.amount), 0),
    [viewFilteredItems]
  );

  const filteredStudentTableCount = filteredStudentRows.length;

  const filteredStudentArrearsTotal = useMemo(
    () => filteredStudentRows.reduce((sum, item) => sum + toAmount(item.invoiceOutstandingBalance), 0),
    [filteredStudentRows]
  );

  const sortedTableItems = useMemo(() => {
    const rowNumberById = new Map(
      tableScopeItems.map((item, index) => [item.id, index + 1])
    );

    const rows = viewFilteredItems.map((item) => ({
      item,
      rowNumber: rowNumberById.get(item.id) || 0
    }));
    const { key, direction } = sortConfig || {};
    const directionFactor = direction === 'asc' ? 1 : -1;

    rows.sort((left, right) => {
      const leftValue = getPaymentSortValue(left.item, key, left.rowNumber);
      const rightValue = getPaymentSortValue(right.item, key, right.rowNumber);

      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        return (leftValue - rightValue) * directionFactor;
      }

      return String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true }) * directionFactor;
    });

    return rows.map((row, index) => ({
      ...row,
      rowNumber:
        hasUserSortedPayments && key !== 'no'
          ? index + 1
          : row.rowNumber
    }));
  }, [hasUserSortedPayments, sortConfig, tableScopeItems, viewFilteredItems]);

  const handleSort = useCallback((key) => {
    setHasUserSortedPayments(true);
    setSortConfig((current) => {
      if (current.key === key) {
        return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: key === 'date' ? 'desc' : 'asc' };
    });
  }, []);

  const sortedStudentRows = useMemo(() => {
    const rowNumberById = new Map(
      studentScopeRows.map((item, index) => [item.studentId || item.studentIndex || item.studentName || item.id, index + 1])
    );

    const rows = filteredStudentRows.map((item) => ({
      item,
      rowNumber: rowNumberById.get(item.studentId || item.studentIndex || item.studentName || item.id) || 0
    }));

    const { key, direction } = studentSortConfig || {};
    const directionFactor = direction === 'asc' ? 1 : -1;

    rows.sort((left, right) => {
      const leftValue = getStudentSortValue(left.item, key, left.rowNumber);
      const rightValue = getStudentSortValue(right.item, key, right.rowNumber);

      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        return (leftValue - rightValue) * directionFactor;
      }

      return String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true }) * directionFactor;
    });

    return rows.map((row, index) => ({
      ...row,
      rowNumber:
        hasUserSortedStudents && key !== 'no'
          ? index + 1
          : row.rowNumber
    }));
  }, [filteredStudentRows, hasUserSortedStudents, studentScopeRows, studentSortConfig]);

  const handleStudentSort = useCallback((key) => {
    setHasUserSortedStudents(true);
    setStudentSortConfig((current) => {
      if (current.key === key) {
        return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: key === 'last_payment' ? 'desc' : 'asc' };
    });
  }, []);

  const tableColumns = useMemo(() => ([
    { key: 'no', label: 'No.' },
    { key: 'name', label: 'Student name' },
    { key: 'index', label: 'Index/App. no.' },
    { key: 'amount', label: 'Amount paid' },
    { key: 'arrears', label: 'Arrears' },
    { key: 'channel', label: 'Channel' },
    { key: 'date', label: 'Date' },
    { key: 'level', label: 'Level' },
    { key: 'invoice', label: 'Invoice' },
    { key: 'stage', label: 'Stage' }
  ]), []);

  const studentTableColumns = useMemo(() => ([
    { key: 'no', label: 'No.' },
    { key: 'name', label: 'Student name' },
    { key: 'index', label: 'Index/App. no.' },
    { key: 'level', label: 'Level' },
    { key: 'hall', label: 'Hall' },
    { key: 'paid', label: 'Verified paid' },
    { key: 'arrears', label: 'Arrears' },
    { key: 'status', label: 'Payment status' },
    { key: 'last_payment', label: 'Last payment' }
  ]), []);

  const paymentMetricValues = useMemo(
    () => ({
      fully_paid: progressSnapshot.fullyPaid,
      almost_done: progressSnapshot.almostDone,
      more_than_half: progressSnapshot.moreThanHalf,
      almost_half: progressSnapshot.almostHalf,
      initiated: progressSnapshot.initiated,
      more_than_start: progressSnapshot.moreThanStart,
      no_payment: progressSnapshot.noPayment,
      previous_arrears: progressSnapshot.previousArrears
    }),
    [progressSnapshot]
  );

  const paymentCards = useMemo(
    () =>
      selectedKpis.map((metricId, index) => {
        const allowedIds = PAYMENT_CARD_KPI_OPTIONS[index] || [];
        const fallbackMetricId = allowedIds[0] || metricId;
        const resolvedMetricId = allowedIds.includes(metricId) ? metricId : fallbackMetricId;
        const metric = PAYMENT_KPI_DEFINITIONS.find((item) => item.id === resolvedMetricId) || PAYMENT_KPI_DEFINITIONS[0];
        const options = allowedIds
          .map((id) => PAYMENT_KPI_DEFINITIONS.find((item) => item.id === id))
          .filter(Boolean);

        return {
          slot: index,
          id: metric.id,
          label: metric.label,
          title: renderPaymentCardTitle(metric.label),
          icon: metric.icon,
          value: Number(paymentMetricValues[metric.id] || 0).toLocaleString(),
          options
        };
      }),
    [paymentMetricValues, selectedKpis]
  );

  const handleMetricSwap = useCallback((slotIndex, metricId) => {
    if (!metricId) return;

    setSelectedKpis((prev) => {
      const next = [...prev];
      const allowedIds = PAYMENT_CARD_KPI_OPTIONS[slotIndex] || [];
      if (!allowedIds.includes(metricId)) return prev;
      next[slotIndex] = metricId;
      return next;
    });
  }, []);

  useEffect(() => {
    loadOverviewData();
  }, [loadOverviewData]);

  useEffect(() => {
    if (!timeStepOptions.some((item) => item.id === timeStep)) {
      setTimeStep('all');
    }
  }, [timeStep, timeStepOptions]);

  useEffect(() => {
    if (!studentTimeStepOptions.some((item) => item.id === studentTimeStep)) {
      setStudentTimeStep('all');
    }
  }, [studentTimeStep, studentTimeStepOptions]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadOverviewData();
    }, 20000);

    const onFocus = () => {
      loadOverviewData();
    };

    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadOverviewData]);

  useEffect(() => {
    if (!pendingPopup) return undefined;
    const timeoutId = setTimeout(() => setPendingPopup(''), 4000);
    return () => clearTimeout(timeoutId);
  }, [pendingPopup]);

  useEffect(() => {
    const handleOutsideInteraction = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest('.kpi-swap-menu')) {
        setOpenMenuSlot(null);
      }
      if (!target.closest('.payments-control-menu')) {
        setOpenControlMenu(null);
      }
    };

    const handleEscapeClose = (event) => {
      if (event.key === 'Escape') {
        setOpenMenuSlot(null);
        setOpenControlMenu(null);
      }
    };

    document.addEventListener('mousedown', handleOutsideInteraction);
    document.addEventListener('touchstart', handleOutsideInteraction);
    document.addEventListener('keydown', handleEscapeClose);

    return () => {
      document.removeEventListener('mousedown', handleOutsideInteraction);
      document.removeEventListener('touchstart', handleOutsideInteraction);
      document.removeEventListener('keydown', handleEscapeClose);
    };
  }, []);

  const closeDetailsModal = useCallback(() => {
    setDetailsItem(null);
    setDetailsLoading(false);
    setDetailModalView('details');
    setReviewDecision('verify');
    setVerifyConfirmed(false);
    setReviewNote('');
  }, []);

  const closeStudentDetailsModal = useCallback(() => {
    setStudentDetailsItem(null);
  }, []);

  const handleDetailsCloseAction = useCallback((event) => {
    event.preventDefault();
    event.stopPropagation();
    closeDetailsModal();
  }, [closeDetailsModal]);

  const handleStudentDetailsCloseAction = useCallback((event) => {
    event.preventDefault();
    event.stopPropagation();
    closeStudentDetailsModal();
  }, [closeStudentDetailsModal]);

  const openReviewWorkspace = useCallback(() => {
    setDetailModalView('review');
    setReviewDecision('verify');
  }, []);

  const openDetailsWorkspace = useCallback(() => {
    setDetailModalView('details');
  }, []);

  const openOfficeChatForStudent = useCallback(() => {
    if (!detailsItem) return;

    navigate('/office-chat', {
      state: {
        prefillChat: {
          memberId: detailsItem.studentId || '',
          name: detailsItem.studentName || '',
          email: detailsItem.studentEmail || '',
          reference: detailsItem.reference || '',
          invoiceCode: detailsItem.invoiceCode || '',
          amount: formatCurrency(detailsItem.amount)
        }
      }
    });

    closeDetailsModal();
  }, [closeDetailsModal, detailsItem, navigate]);

  const applyLocalReviewUpdate = useCallback((mode, note = '') => {
    if (!detailsItem) return null;

    const reviewedAt = new Date().toISOString();
    const amount = toAmount(detailsItem.amount);
    const currentVerified = toAmount(detailsItem.invoiceAmountPaidVerified);
    const total = toAmount(detailsItem.invoiceTotalAmount);

    const nextItem = {
      ...detailsItem,
      status: mode === 'verify' ? 'MANUAL_VERIFIED' : 'REJECTED',
      statusLabel: mode === 'verify' ? 'VERIFIED' : 'REJECTED',
      reviewReason: mode === 'reject' ? note.trim() : '',
      reviewedAt,
      invoiceAmountPaidVerified: mode === 'verify' ? currentVerified + amount : currentVerified,
      invoiceAmountPendingReview: 0,
      invoiceOutstandingBalance: mode === 'verify'
        ? Math.max(total - (currentVerified + amount), 0)
        : Math.max(total - currentVerified, 0)
    };

    setOverviewItems((previous) =>
      previous.map((item) => (item.id === nextItem.id ? nextItem : item))
    );
    setDetailsItem(nextItem);
    return nextItem;
  }, [detailsItem]);

  const runVerify = async () => {
    if (!detailsItem) return;
    if (!verifyConfirmed) return;

    if (isDemoPaymentItem(detailsItem)) {
      applyLocalReviewUpdate('verify');
      setNotice('Payment verified. Student balance updated and they get notified.');
      closeDetailsModal();
      return;
    }

    setIsSaving(true);
    setNotice('');

    const { data, error: saveError } = await safeRequest(() =>
      api.post(`/admin/payments/${detailsItem.id}/verify`, {
        confirmed: true
      }),
      {
        successMessage: "Payment verified. Student notified.",
        errorTitle: "Could not verify payment",
        reportPath: "/reported-issues",
        allowRetry: true
      }
    );

    if (saveError) {
      setNotice(saveError);
      setIsSaving(false);
      return;
    }

    setNotice(data?.message || 'Payment verified. Student balance updated and they get notified.');

    await loadOverviewData();
    setIsSaving(false);
    closeDetailsModal();
  };

  const runReject = async () => {
    if (!detailsItem) return;
    if (!reviewNote.trim()) return;

    if (isDemoPaymentItem(detailsItem)) {
      applyLocalReviewUpdate('reject', reviewNote);
      setNotice('Payment rejected. Student notified.');
      closeDetailsModal();
      return;
    }

    setIsSaving(true);
    setNotice('');

    const { data, error: saveError } = await safeRequest(() =>
      api.post(`/admin/payments/${detailsItem.id}/reject`, {
        reason: reviewNote.trim()
      }),
      {
        successMessage: "Payment rejected. Student notified.",
        errorTitle: "Could not reject payment",
        reportPath: "/reported-issues",
        allowRetry: true
      }
    );

    if (saveError) {
      setNotice(saveError);
      setIsSaving(false);
      return;
    }

    setNotice(data?.message || 'Payment rejected. Student notified.');

    await loadOverviewData();
    setIsSaving(false);
    closeDetailsModal();
  };

  const openDetails = async (item) => {
    if (!item?.id) return;
    setStudentDetailsItem(null);
    setDetailModalView('details');
    setReviewDecision('verify');
    setVerifyConfirmed(false);
    setReviewNote('');
    setDetailsItem(item);
    if (String(item.id).startsWith('demo-')) {
      setDetailsLoading(false);
      return;
    }
    setDetailsLoading(true);
    const { data } = await safeRequest(() => api.get(`/admin/payments/${item.id}`));
    if (data?.item) {
      setDetailsItem(data.item);
    }
    setDetailsLoading(false);
  };

  const openStudentDetails = useCallback((item) => {
    if (!item) return;
    setDetailsItem(null);
    setDetailsLoading(false);
    setStudentDetailsItem(item);
  }, []);

  const selectedStepLabel = selectedTimeStepOption?.label || 'All';
  const subtitleStepPhrase = selectedTimeStepOption?.id === 'all'
    ? `the ${selectedStepLabel}`
    : selectedStepLabel;
  const selectedStudentStepLabel = selectedStudentTimeStepOption?.label || 'All';
  const studentSubtitleStepPhrase = selectedStudentTimeStepOption?.id === 'all'
    ? `the ${selectedStudentStepLabel}`
    : selectedStudentStepLabel;
  const pendingSubtitle =
    viewMode === 'pending'
      ? `Showing bank payments awaiting review for ${selectedRangeOption.label}, focused on ${subtitleStepPhrase}.`
      : viewMode === 'recent'
        ? `Showing the latest payment activity for ${selectedRangeOption.label}, focused on ${subtitleStepPhrase}.`
        : viewMode === 'all'
          ? `Showing all payments for ${selectedRangeOption.label}, focused on ${subtitleStepPhrase}.`
          : `Showing rejected payments for ${selectedRangeOption.label}, focused on ${subtitleStepPhrase}.`;
  const studentsSubtitle = `Showing student payment standing for ${selectedStudentRangeOption.label}, focused on ${studentSubtitleStepPhrase}.`;
  const detailsStatus = detailsItem ? statusChip(resolveReviewStatus(detailsItem)) : null;
  const detailFeeItems = Array.isArray(detailsItem?.feeItems) ? detailsItem.feeItems.slice(0, 8) : [];
  const detailLevelLabel = detailsItem ? resolveLevelDisplay(detailsItem) : '-';
  const detailFinancialItems = detailsItem ? [
    { label: 'Total billed', value: formatCurrency(detailsItem.invoiceTotalAmount) },
    { label: 'Verified paid', value: formatCurrency(detailsItem.invoiceAmountPaidVerified) },
    { label: 'Pending review', value: formatCurrency(detailsItem.invoiceAmountPendingReview) },
    { label: 'Outstanding', value: formatCurrency(detailsItem.invoiceOutstandingBalance) }
  ] : [];
  const detailPersonalItems = detailsItem ? [
    { label: 'Student name', value: readOrDash(detailsItem.studentName) },
    { label: 'Index/Application', value: readOrDash(detailsItem.studentIndex) },
    { label: 'Gender', value: readOrDash(detailsItem.studentGender) }
  ] : [];
  const detailAcademicItems = detailsItem ? [
    { label: 'Student status', value: readOrDash(detailsItem.studentStatus) },
    { label: 'Level', value: detailLevelLabel },
    { label: 'Hall', value: readOrDash(detailsItem.studentHall) },
    { label: 'Programme', value: readOrDash(detailsItem.studentProgram) },
    { label: 'Department', value: readOrDash(detailsItem.studentDepartment) }
  ] : [];
  const detailContactItems = detailsItem ? [
    { label: 'Email', value: readOrDash(detailsItem.studentEmail) },
    { label: 'Phone', value: readOrDash(detailsItem.studentPhone) }
  ] : [];
  const detailChannelLabel = detailsItem ? resolveChannelLabel(detailsItem) : '-';
  const canReviewPayment = detailsItem ? resolveReviewStatus(detailsItem) === 'UNDER_REVIEW' : false;
  const isReviewView = detailModalView === 'review';
  const isRejectDecision = reviewDecision === 'reject';
  const evidenceUrl = detailsItem?.evidence?.fileUrl || '';
  const evidenceIsImage = isImageEvidence(evidenceUrl);
  const detailPaymentItems = detailsItem ? [
    { label: 'Invoice', value: readOrDash(detailsItem.invoiceCode) },
    { label: 'Period', value: readOrDash(detailsItem.invoicePeriodLabel) },
    { label: 'Reference', value: readOrDash(detailsItem.reference) },
    { label: 'Channel', value: detailChannelLabel },
    { label: 'Submitted', value: formatDateTime(detailsItem.submittedAt) },
    {
      label: 'Evidence',
      value: evidenceUrl ? 'Open uploaded file' : detailChannelLabel === 'Bank' ? 'No payslip uploaded' : 'No extra file attached',
      href: evidenceUrl || ''
    }
  ] : [];
  const detailPaymentHistory = useMemo(() => {
    if (!detailsItem) return [];

    const studentKey = detailsItem.studentId || detailsItem.studentIndex || detailsItem.studentName;
    const historyById = new Map();

    overviewItems
      .filter((item) => {
        const itemKey = item.studentId || item.studentIndex || item.studentName;
        return itemKey && itemKey === studentKey;
      })
      .forEach((item) => {
        historyById.set(item.id, item);
      });

    if (!historyById.has(detailsItem.id)) {
      historyById.set(detailsItem.id, detailsItem);
    }

    return Array.from(historyById.values())
      .sort((left, right) => (getPaymentDate(right)?.getTime() || 0) - (getPaymentDate(left)?.getTime() || 0))
      .slice(0, 6);
  }, [detailsItem, overviewItems]);
  const reviewSummaryItems = detailsItem ? [
    { label: 'Amount', value: formatCurrency(detailsItem.amount) },
    { label: 'Reference', value: readOrDash(detailsItem.reference) },
    { label: 'Channel', value: detailChannelLabel },
    { label: 'Submitted', value: formatDateTime(detailsItem.submittedAt) }
  ] : [];
  const detailReviewNote = String(detailsItem?.reviewReason || '').trim();
  const showRejectedReviewNote = resolveReviewStatus(detailsItem) === 'REJECTED' && Boolean(detailReviewNote);
  const studentDetailLevelLabel = studentDetailsItem ? resolveLevelDisplay(studentDetailsItem) : '-';
  const studentDetailStatusLabel = studentDetailsItem
    ? PAYMENT_STATUS_FILTER_OPTIONS.find((option) => option.id === studentDetailsItem.paymentStatusKey)?.label || readOrDash(studentDetailsItem.paymentStatusKey)
    : '-';
  const studentDetailSummaryItems = studentDetailsItem ? [
    { label: 'Total billed', value: formatCurrency(studentDetailsItem.invoiceTotalAmount) },
    { label: 'Verified paid', value: formatCurrency(studentDetailsItem.invoiceAmountPaidVerified) },
    { label: 'Pending review', value: formatCurrency(studentDetailsItem.invoiceAmountPendingReview) },
    { label: 'Outstanding', value: formatCurrency(studentDetailsItem.invoiceOutstandingBalance) }
  ] : [];
  const studentDetailPersonalItems = studentDetailsItem ? [
    { label: 'Student name', value: readOrDash(studentDetailsItem.studentName) },
    { label: 'Index/Application', value: readOrDash(studentDetailsItem.studentIndex) },
    { label: 'Gender', value: readOrDash(studentDetailsItem.studentGender) }
  ] : [];
  const studentDetailAcademicItems = studentDetailsItem ? [
    { label: 'Student status', value: readOrDash(studentDetailsItem.studentStatus) },
    { label: 'Level', value: studentDetailLevelLabel },
    { label: 'Hall', value: readOrDash(studentDetailsItem.studentHall) },
    { label: 'Programme', value: readOrDash(studentDetailsItem.studentProgram) }
  ] : [];
  const studentDetailContactItems = studentDetailsItem ? [
    { label: 'Email', value: readOrDash(studentDetailsItem.studentEmail) },
    { label: 'Phone', value: readOrDash(studentDetailsItem.studentPhone) }
  ] : [];
  const studentDetailStandingItems = studentDetailsItem ? [
    { label: 'Payment status', value: studentDetailStatusLabel },
    { label: 'Last payment', value: formatCurrency(studentDetailsItem.amount) },
    { label: 'Last channel', value: resolveChannelLabel(studentDetailsItem) },
    { label: 'Last submitted', value: formatDateTime(studentDetailsItem.submittedAt) },
    { label: 'Current invoice', value: readOrDash(studentDetailsItem.invoiceCode) },
    { label: 'Reference', value: readOrDash(studentDetailsItem.reference) }
  ] : [];
  const studentDetailPaymentHistory = useMemo(() => {
    if (!studentDetailsItem) return [];

    const studentKey = studentDetailsItem.studentId || studentDetailsItem.studentIndex || studentDetailsItem.studentName;
    const historyById = new Map();

    overviewItems
      .filter((item) => {
        const itemKey = item.studentId || item.studentIndex || item.studentName;
        return itemKey && itemKey === studentKey;
      })
      .forEach((item) => {
        historyById.set(item.id, item);
      });

    if (studentDetailsItem.latestItem && !historyById.has(studentDetailsItem.latestItem.id)) {
      historyById.set(studentDetailsItem.latestItem.id, studentDetailsItem.latestItem);
    }

    return Array.from(historyById.values())
      .sort((left, right) => (getPaymentDate(right)?.getTime() || 0) - (getPaymentDate(left)?.getTime() || 0))
      .slice(0, 8);
  }, [studentDetailsItem, overviewItems]);

  return (
    <main className="mvp-page accounts-payments-page">
      <Helmet>
        <title>Payments | Adboard</title>
      </Helmet>

      <div className="container accounts-payments-v2">
        <PageHeader
          title="Payments"
          subtitle="Get more info about student payments and arrears."
        />

        <section className="mvp-section">
          <div className="payments-stat-grid">
            {paymentCards.map((card) => (
              <StatCard
                key={`payments-kpi-slot-${card.slot}`}
                className={`payments-stat-card${openMenuSlot === card.slot ? ' kpi-menu-open' : ''}`}
                title={card.title}
                value={card.value}
                icon={card.icon}
                headerAction={
                  <div className={`kpi-swap-menu${openMenuSlot === card.slot ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className="kpi-swap-trigger"
                      aria-haspopup="menu"
                      aria-expanded={openMenuSlot === card.slot}
                      aria-controls={`payments-kpi-options-${card.slot}`}
                      aria-label={`Change KPI for card ${card.slot + 1}`}
                      title="Change metric"
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpenMenuSlot((prev) => (prev === card.slot ? null : card.slot));
                      }}
                    >
                      <PiArrowsClockwise />
                    </button>
                    {openMenuSlot === card.slot ? (
                      <div
                        id={`payments-kpi-options-${card.slot}`}
                        className="kpi-swap-options"
                        role="menu"
                        aria-label="Payment KPI options"
                      >
                        {card.options.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            className={`kpi-swap-option${option.id === card.id ? ' is-active' : ''}`}
                            onClick={() => {
                              handleMetricSwap(card.slot, option.id);
                              setOpenMenuSlot(null);
                            }}
                          >
                            <span className="kpi-swap-option-icon">{option.icon}</span>
                            <span className="kpi-swap-option-text">{option.label}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                }
                loading={isOverviewLoading}
              />
            ))}
          </div>
        </section>

        <section className="mvp-card mvp-section">
          {pendingPopup && <div className="payments-popup">{pendingPopup}</div>}

          <div className="payments-table-head">
            <div className="payments-headline-cluster">
              <div className="payments-headline">
                <div className="payments-headline-top">
                  <h2>{selectedViewOption.label}</h2>

                  <div className="payments-table-controls">
                    <div className={`payments-control-menu${openControlMenu === 'view' ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="payments-control-trigger"
                        aria-label={`Payment view: ${selectedViewOption.label}`}
                        title={`Payment view: ${selectedViewOption.label}`}
                        onClick={() => setOpenControlMenu((prev) => (prev === 'view' ? null : 'view'))}
                      >
                        <PiRows />
                      </button>
                      {openControlMenu === 'view' ? (
                        <div className="payments-control-options" role="menu" aria-label="Payment view options">
                          {PAYMENT_VIEW_OPTIONS.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              className={`payments-control-option${option.id === viewMode ? ' is-active' : ''}`}
                              onClick={() => {
                                setViewMode(option.id);
                                setOpenControlMenu(null);
                              }}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className={`payments-control-menu${openControlMenu === 'range' ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="payments-control-trigger"
                        aria-label={`Time range: ${selectedRangeOption.label}`}
                        title={`Time range: ${selectedRangeOption.label}`}
                        onClick={() => setOpenControlMenu((prev) => (prev === 'range' ? null : 'range'))}
                      >
                        <PiCalendarBlank />
                      </button>
                      {openControlMenu === 'range' ? (
                        <div className="payments-control-options" role="menu" aria-label="Time range options">
                          {PAYMENT_RANGE_OPTIONS.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              className={`payments-control-option${option.id === timeRange ? ' is-active' : ''}`}
                              onClick={() => {
                                setTimeRange(option.id);
                                setTimeStep('all');
                                setOpenControlMenu(null);
                              }}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className={`payments-control-menu${openControlMenu === 'step' ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="payments-control-trigger"
                        aria-label={`Time step: ${selectedTimeStepOption?.label || 'All'}`}
                        title={`Time step: ${selectedTimeStepOption?.label || 'All'}`}
                        onClick={() => setOpenControlMenu((prev) => (prev === 'step' ? null : 'step'))}
                      >
                        <PiClock />
                      </button>
                      {openControlMenu === 'step' ? (
                        <div className="payments-control-options" role="menu" aria-label="Time step options">
                          {timeStepOptions.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              className={`payments-control-option${option.id === timeStep ? ' is-active' : ''}`}
                              onClick={() => {
                                setTimeStep(option.id);
                                setOpenControlMenu(null);
                              }}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
                <p>{pendingSubtitle}</p>
              </div>
            </div>

            <div className="payments-table-summary">
              <div className="payments-summary-card">
                <span>Students matched</span>
                <strong>
                  {filteredStudentCount.toLocaleString()}
                  <small> of {totalPaymentStudentCount.toLocaleString()}</small>
                </strong>
              </div>
              <div className="payments-summary-card">
                <span>Total matched amount</span>
                <strong>{formatCurrency(filteredAmountTotal)}</strong>
              </div>
            </div>
          </div>

          {notice && <p className="payments-notice">{notice}</p>}

          <div className="mvp-toolbar">
            <div className="mvp-filters">
              <div className="mvp-chip payments-search-chip">
                <PiMagnifyingGlass className="payments-search-icon" />
                <input
                  className="mvp-input compact payments-search-input"
                  placeholder="Search student, invoice, ref"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <select
                className="mvp-select payments-filter-select payments-filter-select-wide payments-status-filter-select"
                value={paymentStatusFilter}
                onChange={(event) => setPaymentStatusFilter(event.target.value)}
              >
                {PAYMENT_RECORD_STATUS_FILTER_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
              <select
                className="mvp-select payments-filter-select payments-filter-select-narrow"
                value={levelFilter}
                onChange={(event) => setLevelFilter(event.target.value)}
              >
                <option value="all">All levels</option>
                {levelOptions.map((level) => (
                  <option key={level} value={level}>
                    {level === 'Admitted' ? 'Level 100' : level}
                  </option>
                ))}
              </select>
              <select className="mvp-select payments-filter-select payments-filter-select-narrow" value={hallFilter} onChange={(event) => setHallFilter(event.target.value)}>
                <option value="all">All halls</option>
                {hallOptions.map((hall) => (
                  <option key={hall} value={hall}>{hall}</option>
                ))}
              </select>
              <select
                className="mvp-select payments-filter-select payments-filter-select-wide"
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
              >
                <option value="all">All departments</option>
                {departmentOptions.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
              <select
                className="mvp-select payments-filter-select payments-filter-select-compact"
                value={genderFilter}
                onChange={(event) => setGenderFilter(event.target.value)}
              >
                <option value="all">All genders</option>
                {genderOptions.map((gender) => (
                  <option key={gender} value={gender}>{gender}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mvp-table-scroll">
            <table className="mvp-table">
              <thead>
                <tr>
                  {tableColumns.map((column) => (
                    <th key={column.label}>
                      {column.key ? (
                        <button
                          type="button"
                          className={`payments-sort-button${sortConfig.key === column.key ? ' is-active' : ''}`}
                          onClick={() => handleSort(column.key)}
                        >
                          <span>{column.label}</span>
                          <span className="payments-sort-indicator" aria-hidden="true">
                            {sortConfig.key === column.key ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}
                          </span>
                        </button>
                      ) : (
                        column.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isOverviewLoading ? (
                  [0, 1, 2].map((row) => (
                    <tr key={row}>
                      {Array.from({ length: 10 }).map((_, index) => (
                        <td key={index}><Skeleton style={{ width: '82%', height: 12 }} /></td>
                      ))}
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan="10">
                      <EmptyState icon={<PiWarningCircle />} title="Unable to load payments" message={error} />
                    </td>
                  </tr>
                ) : sortedTableItems.length === 0 ? (
                  <tr>
                    <td colSpan="10">
                      <EmptyState icon={<PiReceipt />} title="No payments found" message="No entries match the current filter." />
                    </td>
                  </tr>
                ) : (
                  sortedTableItems.map(({ item, rowNumber }) => {
                    const chip = statusChip(resolveReviewStatus(item));
                    return (
                      <tr
                        key={item.id}
                        className={`payments-row ${paymentRowAccentClass(item)}`}
                        onClick={() => openDetails(item)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openDetails(item);
                          }
                        }}
                        tabIndex={0}
                      >
                        <td>{rowNumber}</td>
                        <td>{item.studentName}</td>
                        <td>{item.studentIndex}</td>
                        <td>{formatCurrency(item.amount)}</td>
                        <td>{formatCurrency(item.invoiceOutstandingBalance)}</td>
                        <td>{resolveChannelLabel(item)}</td>
                        <td>{formatDateOnly(item.submittedAt || item.reviewedAt || item.updatedAt)}</td>
                        <td>{resolveLevelDisplay(item)}</td>
                        <td>{readOrDash(item.invoiceCode)}</td>
                        <td><span className={`status-tag ${chip.tone}`}>{chip.label}</span></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {isOverviewRefreshing && viewFilteredItems.length > 0 ? (
            <div className="payments-refresh-strip" aria-live="polite">
              <span className="payments-refresh-strip-dot" />
              <span>Updating records in the background.</span>
            </div>
          ) : null}
        </section>

        <section className="mvp-card mvp-section">
          <div className="payments-table-head">
            <div className="payments-headline-cluster">
              <div className="payments-headline">
                <div className="payments-headline-top">
                  <h2>All Students</h2>

                  <div className="payments-table-controls">
                    <div className={`payments-control-menu${openControlMenu === 'student-range' ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="payments-control-trigger"
                        aria-label={`Student time range: ${selectedStudentRangeOption.label}`}
                        title={`Student time range: ${selectedStudentRangeOption.label}`}
                        onClick={() => setOpenControlMenu((prev) => (prev === 'student-range' ? null : 'student-range'))}
                      >
                        <PiCalendarBlank />
                      </button>
                      {openControlMenu === 'student-range' ? (
                        <div className="payments-control-options" role="menu" aria-label="Student time range options">
                          {PAYMENT_RANGE_OPTIONS.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              className={`payments-control-option${option.id === studentTimeRange ? ' is-active' : ''}`}
                              onClick={() => {
                                setStudentTimeRange(option.id);
                                setStudentTimeStep('all');
                                setOpenControlMenu(null);
                              }}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className={`payments-control-menu${openControlMenu === 'student-step' ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="payments-control-trigger"
                        aria-label={`Student time step: ${selectedStudentTimeStepOption?.label || 'All'}`}
                        title={`Student time step: ${selectedStudentTimeStepOption?.label || 'All'}`}
                        onClick={() => setOpenControlMenu((prev) => (prev === 'student-step' ? null : 'student-step'))}
                      >
                        <PiClock />
                      </button>
                      {openControlMenu === 'student-step' ? (
                        <div className="payments-control-options" role="menu" aria-label="Student time step options">
                          {studentTimeStepOptions.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              className={`payments-control-option${option.id === studentTimeStep ? ' is-active' : ''}`}
                              onClick={() => {
                                setStudentTimeStep(option.id);
                                setOpenControlMenu(null);
                              }}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
                <p>{studentsSubtitle}</p>
              </div>
            </div>

            <div className="payments-table-summary">
              <div className="payments-summary-card">
                <span>Students matched</span>
                <strong>
                  {filteredStudentTableCount.toLocaleString()}
                  <small> of {totalPaymentStudentCount.toLocaleString()}</small>
                </strong>
              </div>
              <div className="payments-summary-card">
                <span>Total arrears</span>
                <strong>{formatCurrency(filteredStudentArrearsTotal)}</strong>
              </div>
            </div>
          </div>

          <div className="mvp-toolbar">
            <div className="mvp-filters">
              <div className="mvp-chip payments-search-chip">
                <PiMagnifyingGlass className="payments-search-icon" />
                <input
                  className="mvp-input compact payments-search-input"
                  placeholder="Search student, index, dept"
                  value={studentQuery}
                  onChange={(event) => setStudentQuery(event.target.value)}
                />
              </div>
              <select
                className="mvp-select payments-filter-select payments-filter-select-wide payments-status-filter-select"
                value={studentPaymentStatusFilter}
                onChange={(event) => setStudentPaymentStatusFilter(event.target.value)}
              >
                {PAYMENT_STATUS_FILTER_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
              <select
                className="mvp-select payments-filter-select payments-filter-select-narrow"
                value={studentLevelFilter}
                onChange={(event) => setStudentLevelFilter(event.target.value)}
              >
                <option value="all">All levels</option>
                {studentLevelOptions.map((level) => (
                  <option key={level} value={level}>
                    {level === 'Admitted' ? 'Level 100' : level}
                  </option>
                ))}
              </select>
              <select
                className="mvp-select payments-filter-select payments-filter-select-narrow"
                value={studentHallFilter}
                onChange={(event) => setStudentHallFilter(event.target.value)}
              >
                <option value="all">All halls</option>
                {studentHallOptions.map((hall) => (
                  <option key={hall} value={hall}>{hall}</option>
                ))}
              </select>
              <select
                className="mvp-select payments-filter-select payments-filter-select-wide"
                value={studentDepartmentFilter}
                onChange={(event) => setStudentDepartmentFilter(event.target.value)}
              >
                <option value="all">All departments</option>
                {studentDepartmentOptions.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
              <select
                className="mvp-select payments-filter-select payments-filter-select-compact"
                value={studentGenderFilter}
                onChange={(event) => setStudentGenderFilter(event.target.value)}
              >
                <option value="all">All genders</option>
                {studentGenderOptions.map((gender) => (
                  <option key={gender} value={gender}>{gender}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mvp-table-scroll">
            <table className="mvp-table">
              <thead>
                <tr>
                  {studentTableColumns.map((column) => (
                    <th key={column.label}>
                      <button
                        type="button"
                        className={`payments-sort-button${studentSortConfig.key === column.key ? ' is-active' : ''}`}
                        onClick={() => handleStudentSort(column.key)}
                      >
                        <span>{column.label}</span>
                        <span className="payments-sort-indicator" aria-hidden="true">
                          {studentSortConfig.key === column.key ? (studentSortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}
                        </span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isOverviewLoading ? (
                  [0, 1, 2].map((row) => (
                    <tr key={`student-skeleton-${row}`}>
                      {Array.from({ length: studentTableColumns.length }).map((_, index) => (
                        <td key={index}><Skeleton style={{ width: '82%', height: 12 }} /></td>
                      ))}
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan={studentTableColumns.length}>
                      <EmptyState icon={<PiWarningCircle />} title="Unable to load students" message={error} />
                    </td>
                  </tr>
                ) : sortedStudentRows.length === 0 ? (
                  <tr>
                    <td colSpan={studentTableColumns.length}>
                      <EmptyState icon={<PiReceipt />} title="No students found" message="No student records match the current filter." />
                    </td>
                  </tr>
                ) : (
                  sortedStudentRows.map(({ item, rowNumber }) => {
                    const paymentStatusLabel =
                      PAYMENT_STATUS_FILTER_OPTIONS.find((option) => option.id === item.paymentStatusKey)?.label || readOrDash(item.paymentStatusKey);
                    return (
                      <tr
                        key={`student-row-${item.studentId || item.studentIndex || item.studentName || item.id}`}
                        className={`payments-row ${studentRowAccentClass(item)}`}
                        onClick={() => openStudentDetails(item)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openStudentDetails(item);
                          }
                        }}
                        tabIndex={0}
                      >
                        <td>{rowNumber}</td>
                        <td>{item.studentName}</td>
                        <td>{item.studentIndex}</td>
                        <td>{resolveLevelDisplay(item)}</td>
                        <td>{readOrDash(item.studentHall)}</td>
                        <td>{formatCurrency(item.invoiceAmountPaidVerified)}</td>
                        <td>{formatCurrency(item.invoiceOutstandingBalance)}</td>
                        <td>{paymentStatusLabel}</td>
                        <td>{formatDateOnly(item.submittedAt || item.reviewedAt || item.updatedAt)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {detailsItem && (
        <div className="payments-modal-shell" role="dialog" aria-modal="true">
          <div className="payments-modal payments-modal-details" onClick={(event) => event.stopPropagation()}>
            <header className="payments-detail-header">
              <div className="payments-detail-header-main">
                {isReviewView ? (
                  <button
                    type="button"
                    className="payments-detail-back"
                    onClick={openDetailsWorkspace}
                  >
                    <PiArrowLeft />
                    <span>Back to details</span>
                  </button>
                ) : null}
                <h3>{isReviewView ? 'Review Payment' : 'Payment Detail'}</h3>
              </div>
              <button
                type="button"
                className="payments-detail-close-icon"
                aria-label="Close payment detail"
                title="Close"
                onMouseDown={handleDetailsCloseAction}
                onClick={handleDetailsCloseAction}
              >
                <PiX />
              </button>
            </header>
            {detailsLoading ? (
              <section className="payments-detail-section payments-detail-loading">
                <h4>Loading details...</h4>
                <Skeleton style={{ width: '100%', height: 12 }} />
                <Skeleton style={{ width: '92%', height: 12 }} />
                <Skeleton style={{ width: '88%', height: 12 }} />
              </section>
            ) : isReviewView ? (
              <div className="payments-review-layout">
                <aside className="payments-review-rail">
                  <section className="payments-detail-hero payments-review-hero">
                    <span className="payments-detail-kicker">Review queue</span>
                    <h4>{readOrDash(detailsItem.studentName)}</h4>
                    <p>
                      {readOrDash(detailsItem.invoiceCode)} · {readOrDash(detailsItem.studentIndex)}
                    </p>
                    <div className="payments-detail-badges">
                      <span className={`status-tag ${detailsStatus?.tone || 'neutral'}`}>{detailsStatus?.label || '-'}</span>
                      <span className="payments-detail-badge">{detailLevelLabel}</span>
                      <span className="payments-detail-badge">{detailChannelLabel}</span>
                    </div>
                  </section>

                  <section className="payments-detail-section payments-review-summary">
                    <h4>Decision checkpoint</h4>
                    <div className="payments-review-summary-list">
                      {reviewSummaryItems.map((item) => (
                        <div key={item.label} className="payments-detail-list-row">
                          <span>{item.label}</span>
                          <strong>{item.value}</strong>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="payments-detail-section payments-review-actions-card">
                    <h4>Student follow-up</h4>
                    <p>If anything does not match, query the student before making a final decision.</p>
                    <button type="button" className="btn btn-outline payments-review-chat-btn" onClick={openOfficeChatForStudent}>
                      <PiChatsCircle />
                      <span>Query in Office Chat</span>
                    </button>
                  </section>
                </aside>

                <div className="payments-review-main">
                  <section className="payments-detail-section payments-review-evidence">
                    <div className="payments-review-section-head">
                      <h4>{detailChannelLabel === 'Bank' ? 'Payslip evidence' : 'Payment evidence'}</h4>
                      {evidenceUrl ? (
                        <a className="payments-detail-link" href={evidenceUrl} target="_blank" rel="noreferrer">
                          Open original
                        </a>
                      ) : null}
                    </div>
                    {evidenceUrl ? (
                      evidenceIsImage ? (
                        <div className="payments-review-image-wrap">
                          <img
                            className="payments-review-image"
                            src={evidenceUrl}
                            alt={`Payslip from ${readOrDash(detailsItem.studentName)}`}
                          />
                        </div>
                      ) : (
                        <div className="payments-review-file-card">
                          <PiImageSquare />
                          <div>
                            <strong>Uploaded proof is available</strong>
                            <p>Open the original file to inspect the submitted bank payslip.</p>
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="payments-review-file-card is-empty">
                        <PiImageSquare />
                        <div>
                          <strong>{detailChannelLabel === 'Bank' ? 'No payslip uploaded' : 'No extra file attached'}</strong>
                          <p>
                            {detailChannelLabel === 'Bank'
                              ? 'The student did not attach a bank slip to this submission.'
                              : 'This payment came through Howfar, so there may be no separate slip to inspect here.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </section>

                  <section className="payments-detail-section payments-review-decision">
                    <h4>Decision</h4>
                    <div className="payments-review-decision-toggle" role="tablist" aria-label="Review decision">
                      <button
                        type="button"
                        className={`payments-review-decision-chip${!isRejectDecision ? ' is-active' : ''}`}
                        onClick={() => setReviewDecision('verify')}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className={`payments-review-decision-chip${isRejectDecision ? ' is-active is-danger' : ''}`}
                        onClick={() => {
                          setReviewDecision('reject');
                          setVerifyConfirmed(false);
                        }}
                      >
                        Reject
                      </button>
                    </div>

                    {!isRejectDecision ? (
                      <label className="checkbox-row payments-review-checkbox">
                        <input
                          type="checkbox"
                          checked={verifyConfirmed}
                          onChange={(event) => setVerifyConfirmed(event.target.checked)}
                        />
                        I confirm the submitted payment matches the record and can be applied to the student's arrears.
                      </label>
                    ) : (
                      <>
                        <p>This note will be sent to the student as feedback on the rejected payment.</p>
                        <label className="payments-review-field">
                          <span>Feedback note to student</span>
                          <textarea
                            rows={5}
                            value={reviewNote}
                            onChange={(event) => setReviewNote(event.target.value)}
                            placeholder="Explain what is wrong with the payment or payslip and what the student should do next."
                          />
                        </label>
                      </>
                    )}
                  </section>
                </div>
              </div>
            ) : (
              <div className="payments-detail-layout">
                <aside className="payments-detail-rail">
                  <section className="payments-detail-hero">
                    <span className="payments-detail-kicker">Payment attempt</span>
                    <h4>{readOrDash(detailsItem.studentName)}</h4>
                    <p>
                      {readOrDash(detailsItem.invoiceCode)} · {readOrDash(detailsItem.studentIndex)}
                    </p>
                    <div className="payments-detail-badges">
                      <span className={`status-tag ${detailsStatus?.tone || 'neutral'}`}>{detailsStatus?.label || '-'}</span>
                      <span className="payments-detail-badge">{detailLevelLabel}</span>
                      <span className="payments-detail-badge">{detailChannelLabel}</span>
                    </div>
                  </section>

                  <section className="payments-detail-summary-grid">
                    <div className="payments-detail-summary-card payments-detail-summary-card-strong">
                      <span>This attempt</span>
                      <strong>{formatCurrency(detailsItem.amount)}</strong>
                    </div>
                    {detailFinancialItems.map((item) => (
                      <div key={item.label} className="payments-detail-summary-card">
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </section>

                  <section className="payments-detail-section payments-detail-section-compact">
                    <div className="payments-detail-section-head">
                      <h4>Payment history</h4>
                      <span>{detailPaymentHistory.length} record{detailPaymentHistory.length === 1 ? '' : 's'}</span>
                    </div>
                    {detailPaymentHistory.length > 0 ? (
                      <div className="payments-history-list">
                        {detailPaymentHistory.map((historyItem) => {
                          const historyStatus = statusChip(resolveReviewStatus(historyItem));
                          const isCurrentAttempt = historyItem.id === detailsItem.id;
                          return (
                            <div
                              key={historyItem.id}
                              className={`payments-history-item${isCurrentAttempt ? ' is-current' : ''}`}
                            >
                              <div className="payments-history-item-top">
                                <div>
                                  <strong>{formatCurrency(historyItem.amount)}</strong>
                                  <span>{readOrDash(historyItem.invoiceCode)}</span>
                                </div>
                                <time>{formatDateOnly(historyItem.submittedAt || historyItem.reviewedAt || historyItem.updatedAt)}</time>
                              </div>
                              <div className="payments-history-item-meta">
                                <span>{resolveChannelLabel(historyItem)}</span>
                                <span className={`status-tag ${historyStatus.tone}`}>{historyStatus.label}</span>
                                {isCurrentAttempt ? <span className="payments-history-current">Current</span> : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="payments-detail-empty">No payment history available for this student.</p>
                    )}
                  </section>
                </aside>

                <div className="payments-detail-main">
                  <section className="payments-detail-section">
                    <h4>Personal</h4>
                    <div className="payments-detail-list">
                      {detailPersonalItems.map((item) => (
                        <div key={item.label} className="payments-detail-list-row">
                          <span>{item.label}</span>
                          <strong>{item.value}</strong>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="payments-detail-section">
                    <h4>Academic</h4>
                    <div className="payments-detail-list">
                      {detailAcademicItems.map((item) => (
                        <div key={item.label} className="payments-detail-list-row">
                          <span>{item.label}</span>
                          <strong>{item.value}</strong>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="payments-detail-section payments-detail-section-wide">
                    <h4>Contact</h4>
                    <div className="payments-detail-list">
                      {detailContactItems.map((item) => (
                        <div key={item.label} className="payments-detail-list-row">
                          <span>{item.label}</span>
                          <strong>{item.value}</strong>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="payments-detail-section payments-detail-section-wide">
                    <h4>Payment record</h4>
                    <div className="payments-detail-list">
                      {detailPaymentItems.map((item) => (
                        <div key={item.label} className="payments-detail-list-row">
                          <span>{item.label}</span>
                          {item.href ? (
                            <a className="payments-detail-link" href={item.href} target="_blank" rel="noreferrer">
                              {item.value}
                            </a>
                          ) : (
                            <strong>{item.value}</strong>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="payments-detail-section payments-detail-section-wide">
                    <h4>Fee items</h4>
                    {detailFeeItems.length > 0 ? (
                      <div className="payments-detail-fee-list">
                        {detailFeeItems.map((feeItem, index) => {
                          const name = feeItem?.name || feeItem?.title || `Fee item ${index + 1}`;
                          const amount = feeItem?.amount;
                          return (
                            <div key={`${name}-${index}`} className="payments-detail-fee-row">
                              <span>{name}</span>
                              <strong>{amount === undefined ? '-' : formatCurrency(amount)}</strong>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="payments-detail-empty">No fee items captured on this invoice.</p>
                    )}
                  </section>

                  {showRejectedReviewNote ? (
                    <section className="payments-detail-section payments-detail-section-wide">
                      <h4>Rejection feedback</h4>
                      <div className="payments-detail-note">
                        {detailReviewNote}
                      </div>
                    </section>
                  ) : null}
                </div>
              </div>
            )}
            <footer>
              {isReviewView ? (
                <>
                  <button type="button" className="btn btn-outline" onClick={openDetailsWorkspace} disabled={isSaving}>
                    Back
                  </button>
                  {isRejectDecision ? (
                    <button type="button" className="btn btn-outline danger" disabled={!reviewNote.trim() || isSaving} onClick={runReject}>
                      {isSaving ? 'Rejecting...' : 'Reject and notify'}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary" disabled={!verifyConfirmed || isSaving} onClick={runVerify}>
                      {isSaving ? 'Approving...' : 'Approve payment'}
                    </button>
                  )}
                </>
              ) : canReviewPayment ? (
                <>
                  <button type="button" className="btn btn-outline" onClick={closeDetailsModal}>
                    Close
                  </button>
                  <button type="button" className="btn btn-primary" onClick={openReviewWorkspace} disabled={isSaving}>
                    Review payment
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-outline" onClick={closeDetailsModal}>
                  Close
                </button>
              )}
            </footer>
          </div>
        </div>
      )}

      {studentDetailsItem && (
        <div className="payments-modal-shell" role="dialog" aria-modal="true">
          <div className="payments-modal payments-modal-details" onClick={(event) => event.stopPropagation()}>
            <header className="payments-detail-header">
              <div className="payments-detail-header-main">
                <h3>Student Info</h3>
              </div>
              <button
                type="button"
                className="payments-detail-close-icon"
                aria-label="Close student info"
                title="Close"
                onMouseDown={handleStudentDetailsCloseAction}
                onClick={handleStudentDetailsCloseAction}
              >
                <PiX />
              </button>
            </header>

            <div className="payments-detail-layout payments-student-layout">
              <aside className="payments-detail-rail">
                <section className="payments-detail-hero">
                  <span className="payments-detail-kicker">Student record</span>
                  <h4>{readOrDash(studentDetailsItem.studentName)}</h4>
                  <p>
                    {readOrDash(studentDetailsItem.studentIndex)} · {readOrDash(studentDetailsItem.studentProgram)}
                  </p>
                  <div className="payments-detail-badges">
                    <span className="payments-detail-badge">{studentDetailStatusLabel}</span>
                    <span className="payments-detail-badge">{studentDetailLevelLabel}</span>
                    <span className="payments-detail-badge">{readOrDash(studentDetailsItem.studentHall)}</span>
                  </div>
                </section>

                <section className="payments-detail-summary-grid">
                  {studentDetailSummaryItems.map((item) => (
                    <div key={item.label} className="payments-detail-summary-card">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </section>

                <section className="payments-detail-section payments-detail-section-compact payments-detail-section-wide">
                  <div className="payments-detail-section-head">
                    <h4>Payment history</h4>
                    <span>{studentDetailPaymentHistory.length} record{studentDetailPaymentHistory.length === 1 ? '' : 's'}</span>
                  </div>
                  {studentDetailPaymentHistory.length > 0 ? (
                    <div className="payments-history-list">
                      {studentDetailPaymentHistory.map((historyItem) => {
                        const historyStatus = statusChip(resolveReviewStatus(historyItem));
                        return (
                          <div key={historyItem.id} className="payments-history-item">
                            <div className="payments-history-item-top">
                              <div>
                                <strong>{formatCurrency(historyItem.amount)}</strong>
                                <span>{readOrDash(historyItem.invoiceCode)}</span>
                              </div>
                              <time>{formatDateOnly(historyItem.submittedAt || historyItem.reviewedAt || historyItem.updatedAt)}</time>
                            </div>
                            <div className="payments-history-item-meta">
                              <span>{resolveChannelLabel(historyItem)}</span>
                              <span className={`status-tag ${historyStatus.tone}`}>{historyStatus.label}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="payments-detail-empty">No payment history available for this student.</p>
                  )}
                </section>
              </aside>

              <div className="payments-detail-main">
                <section className="payments-detail-section">
                  <h4>Personal</h4>
                  <div className="payments-detail-list">
                    {studentDetailPersonalItems.map((item) => (
                      <div key={item.label} className="payments-detail-list-row">
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="payments-detail-section">
                  <h4>Academic</h4>
                  <div className="payments-detail-list">
                    {studentDetailAcademicItems.map((item) => (
                      <div key={item.label} className="payments-detail-list-row">
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="payments-detail-section payments-detail-section-wide">
                  <h4>Contact</h4>
                  <div className="payments-detail-list">
                    {studentDetailContactItems.map((item) => (
                      <div key={item.label} className="payments-detail-list-row">
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="payments-detail-section payments-detail-section-wide">
                  <h4>Current standing</h4>
                  <div className="payments-detail-list">
                    {studentDetailStandingItems.map((item) => (
                      <div key={item.label} className="payments-detail-list-row">
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>

            <footer>
              <button type="button" className="btn btn-outline" onClick={closeStudentDetailsModal}>
                Close
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}
