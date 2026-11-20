
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');
const { emitRealtime } = require('../utils/realtime');
const { createAuditLog } = require('../utils/auditLog');
const {
  initializePaystackTransaction,
  verifyPaystackTransaction,
  verifyPaystackWebhookSignature
} = require('../services/paystackService');
const {
  VERIFIED_ATTEMPT_STATUSES,
  toAmount,
  computeInvoiceState,
  formatInvoice,
  ensureDefaultPaymentChannels,
  ensureCurrentInvoice,
  syncStudentBalance,
  syncLegacyFeeAccount,
  upsertLegacyPayment,
  applyVerifiedPayment,
  rejectPaymentAttempt
} = require('../services/paymentEngine');

const ATTEMPT_STATUS_LABELS = {
  AUTO_VERIFIED: 'AUTO VERIFIED',
  MANUAL_VERIFIED: 'VERIFIED',
  UNDER_REVIEW: 'UNDER REVIEW',
  REJECTED: 'REJECTED',
  FAILED: 'FAILED',
  INITIATED: 'PENDING',
  CANCELLED: 'CANCELLED'
};

const VERIFIED_FILTER_STATUSES = ['AUTO_VERIFIED', 'MANUAL_VERIFIED'];
const PAYSTACK_TOTAL_CHARGE_RATE = Number(process.env.PAYSTACK_TOTAL_CHARGE_RATE || 0.0195);
const PAYSTACK_STUDENT_CHARGE_RATE = Number(process.env.PAYSTACK_STUDENT_CHARGE_RATE || 0.0095);
const PAYSTACK_PLATFORM_CHARGE_RATE = Math.max(
  PAYSTACK_TOTAL_CHARGE_RATE - PAYSTACK_STUDENT_CHARGE_RATE,
  0
);

const roundMoney = (value) => Math.round(Number(value || 0) * 100) / 100;
const toKobo = (value) => Math.round(toAmount(value) * 100);

const buildPaystackChargeBreakdown = (baseAmount) => {
  const principal = toAmount(baseAmount);
  const studentCharge = roundMoney(principal * PAYSTACK_STUDENT_CHARGE_RATE);
  const platformCharge = roundMoney(principal * PAYSTACK_PLATFORM_CHARGE_RATE);
  const totalCharge = roundMoney(principal * PAYSTACK_TOTAL_CHARGE_RATE);
  const checkoutTotal = roundMoney(principal + studentCharge);

  return {
    baseAmount: principal,
    studentCharge,
    platformCharge,
    totalCharge,
    checkoutTotal,
    studentChargeRate: PAYSTACK_STUDENT_CHARGE_RATE,
    platformChargeRate: PAYSTACK_PLATFORM_CHARGE_RATE,
    totalChargeRate: PAYSTACK_TOTAL_CHARGE_RATE
  };
};

const normalizePaystackMethod = (method) => {
  const normalized = String(method || '').trim().toLowerCase();
  if (normalized === 'card') return 'card';
  if (normalized === 'bank_transfer' || normalized === 'bank') return 'bank_transfer';
  if (normalized === 'momo' || normalized === 'mobile_money') return 'momo';
  return 'momo';
};

const resolvePaystackChannelsForMethod = (method) => {
  const normalized = normalizePaystackMethod(method);
  if (normalized === 'card') return ['card'];
  if (normalized === 'bank_transfer') return ['bank_transfer'];
  return ['mobile_money'];
};

const resolveHowfarBaseUrl = () => {
  const explicit = String(process.env.HOWFAR_CONTINUING_URL || '').trim();
  if (explicit) return explicit;

  const corsOrigins = String(process.env.CORS_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return corsOrigins.find((origin) => /howfar/i.test(origin)) || corsOrigins[0] || '';
};

const resolveHowfarUrl = (path = '/fees') => {
  const base = resolveHowfarBaseUrl();
  if (!base) return '';
  try {
    return new URL(path.replace(/^\//, ''), base.replace(/\/$/, '') + '/').toString();
  } catch (error) {
    return '';
  }
};

const resolvePaystackCallbackUrl = ({ admission = false } = {}) => {
  if (admission) {
    return (
      process.env.PAYSTACK_ADMISSION_CALLBACK_URL ||
      resolveHowfarUrl('/admission') ||
      process.env.PAYSTACK_CALLBACK_URL ||
      resolveHowfarUrl('/fees')
    );
  }

  return process.env.PAYSTACK_CALLBACK_URL || resolveHowfarUrl('/fees');
};

const toReferenceToken = (value, fallback = 'STUDENT') => {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  if (!cleaned) return fallback;
  return cleaned.slice(0, 24);
};

const getAdmissionSecret = () =>
  process.env.ADMISSION_LINK_SECRET || process.env.JWT_ACCESS_SECRET;

const verifyAdmissionToken = (token) => {
  if (!token) return null;
  const secret = getAdmissionSecret();
  if (!secret) return null;
  try {
    const payload = jwt.verify(token, secret);
    if (payload.purpose !== 'admissions_access') return null;
    return payload;
  } catch (error) {
    return null;
  }
};

const toDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const normalizeAttemptStatusForLegacy = (status) => {
  const value = String(status || '').toUpperCase();
  if (value === 'AUTO_VERIFIED' || value === 'MANUAL_VERIFIED') return 'Completed';
  if (value === 'UNDER_REVIEW' || value === 'INITIATED') return 'Pending';
  if (value === 'REJECTED') return 'Rejected';
  if (value === 'FAILED' || value === 'CANCELLED') return 'Failed';
  return status || 'Pending';
};

const notifyAccountsDesk = async ({ collegeId, message, payload = {} }) => {
  const admins = await prisma.admin.findMany({
    where: {
      collegeId,
      OR: [
        { activeRole: { in: ['accounts_office', 'finance_office', 'principal', 'vice_principal'] } },
        { mainRole: { in: ['accounts_office', 'finance_office', 'principal', 'vice_principal'] } }
      ]
    },
    select: { id: true }
  });

  if (!admins.length) return [];

  await prisma.notification.createMany({
    data: admins.map((admin) => ({
      collegeId,
      userId: admin.id,
      title: 'Payment update',
      message,
      type: 'payments',
      metadata: payload
    }))
  });

  return admins.map((admin) => admin.id);
};

const notifyStudent = async ({ collegeId, userId, title, message, metadata = {} }) => {
  if (!userId) return;
  await prisma.notification.create({
    data: {
      collegeId,
      userId,
      title,
      message,
      type: 'payments',
      metadata
    }
  });
};

const serializeAttemptForHistory = (attempt) => {
  const evidence = Array.isArray(attempt.evidences) && attempt.evidences.length > 0
    ? attempt.evidences[0]
    : null;

  return {
    id: attempt.id,
    attemptId: attempt.id,
    amount: toAmount(attempt.amount),
    status: attempt.status,
    statusLabel: ATTEMPT_STATUS_LABELS[attempt.status] || attempt.status,
    channel: attempt.channel?.type || 'PAYMENT',
    channelLabel: attempt.channel?.label || 'Payment',
    reference: evidence?.reference || attempt.reference || '',
    reviewReason: attempt.reviewReason || null,
    createdAt: attempt.createdAt,
    submittedAt: attempt.submittedAt,
    reviewedAt: attempt.reviewedAt,
    date: attempt.createdAt ? new Date(attempt.createdAt).toISOString().slice(0, 10) : '',
    receipt: evidence?.reference || attempt.reference || attempt.id,
    method: attempt.channel?.label || 'Payment'
  };
};

const serializeAttemptForAdmin = (attempt) => {
  const evidence = Array.isArray(attempt.evidences) && attempt.evidences.length > 0
    ? attempt.evidences[0]
    : null;

  const student = attempt.invoice?.student;
  const invoice = attempt.invoice || {};
  const feeItems = Array.isArray(invoice.feeItems) ? invoice.feeItems : [];
  const studentName = `${student?.firstName || ''} ${student?.lastName || ''}`.trim() || 'Student';
  const studentIndex = student?.indexNo || student?.applicationNumber || student?.studentId || '';
  const totalAmount = toAmount(invoice.totalAmount);
  const amountPaidVerified = toAmount(invoice.amountPaidVerified);
  const amountPendingReview = toAmount(invoice.amountPendingReview);
  const outstanding = Math.max(0, totalAmount - amountPaidVerified);

  return {
    id: attempt.id,
    invoice: attempt.invoice?.invoiceCode || '-',
    invoiceCode: attempt.invoice?.invoiceCode || '-',
    invoiceStatus: invoice.status || '',
    invoicePeriodLabel: invoice.periodLabel || '',
    invoiceTotalAmount: totalAmount,
    invoiceAmountPaidVerified: amountPaidVerified,
    invoiceAmountPendingReview: amountPendingReview,
    invoiceOutstandingBalance: outstanding,
    feeItemsCount: feeItems.length,
    feeItems,
    studentName,
    studentId: student?.id || '',
    studentIndex,
    studentStatus: student?.status || '',
    studentAdmissionStatus: student?.admissionStatus || '',
    studentLevel: student?.level || student?.year || '',
    studentHall: student?.hall || '',
    studentProgram: student?.program || '',
    studentDepartment: student?.department || '',
    studentEmail: student?.email || '',
    studentPhone: student?.phone || '',
    studentGender: student?.gender || '',
    amount: toAmount(attempt.amount),
    channel: attempt.channel?.type || 'PAYMENT',
    channelLabel: attempt.channel?.label || 'Payment',
    channelMode: attempt.channel?.mode || '',
    reference: evidence?.reference || attempt.reference || '-',
    submittedAt: attempt.submittedAt,
    reviewedAt: attempt.reviewedAt,
    status: attempt.status,
    statusLabel: ATTEMPT_STATUS_LABELS[attempt.status] || attempt.status,
    reviewReason: attempt.reviewReason || null,
    evidence: evidence
      ? {
          type: evidence.type,
          fileUrl: evidence.fileUrl,
          payerPhone: evidence.payerPhone,
          bankName: evidence.bankName,
          notes: evidence.notes,
          paidAt: evidence.paidAt,
          reference: evidence.reference
        }
      : null,
    attempt
  };
};

const ensureChannelByType = async ({ collegeId, type }) => {
  await ensureDefaultPaymentChannels({ collegeId });
  const channel = await prisma.paymentChannel.findFirst({
    where: {
      collegeId,
      type,
      isActive: true
    }
  });
  return channel;
};

const resolveInvoiceForRequest = async ({
  collegeId,
  studentId,
  invoiceId,
  invoiceCode,
  allowCreate = false
}) => {
  let invoice = null;

  if (invoiceId) {
    invoice = await prisma.feeInvoice.findFirst({
      where: {
        id: invoiceId,
        collegeId,
        ...(studentId ? { studentId } : {})
      }
    });
  } else if (invoiceCode) {
    invoice = await prisma.feeInvoice.findFirst({
      where: {
        invoiceCode,
        collegeId,
        ...(studentId ? { studentId } : {})
      }
    });
  } else if (studentId) {
    invoice = await ensureCurrentInvoice({
      collegeId,
      studentId,
      createIfMissing: allowCreate
    });
  }

  return invoice ? formatInvoice(invoice) : null;
};

const syncAdmissionPaymentStatus = async ({ paymentRecord, status }) => {
  if (!paymentRecord || status !== 'success') return;
  const metadata = paymentRecord.metadata || {};
  const admissionApplicationId = metadata.admissionApplicationId;
  const admissionApplicationNumber = metadata.applicationNumber;
  if (!admissionApplicationId && !admissionApplicationNumber) return;

  const where = admissionApplicationId
    ? { id: admissionApplicationId }
    : { collegeId: paymentRecord.collegeId, applicationNumber: admissionApplicationNumber };

  await prisma.admissionApplication.updateMany({
    where,
    data: {
      paymentStatus: 'confirmed',
      paymentReference: paymentRecord.reference,
      status: 'in_progress'
    }
  });
};
const initializeAdmissionPayment = async (req, res) => {
  const collegeId = req.collegeId;
  const { amount, invoiceId, studentId, applicationNumber, admissionToken } = req.body;
  if (!amount) return res.status(400).json({ message: 'amount is required' });
  const amountValue = toAmount(amount);
  if (amountValue <= 0) return res.status(400).json({ message: 'Amount must be greater than zero.' });
  const chargeBreakdown = buildPaystackChargeBreakdown(amountValue);

  const admissionPayload = verifyAdmissionToken(admissionToken);
  const userType = req.user?.userType || (applicationNumber ? 'admission' : null);
  if (!['admin', 'student', 'admission'].includes(userType)) {
    return res.status(403).json({ message: 'Unsupported user type for payments' });
  }

  const targetId = userType === 'student' ? req.user?.id : studentId;

  let user = null;
  let admission = null;
  let resolvedStudentId = targetId;

  if (targetId) {
    user = await prisma.student.findFirst({ where: { id: targetId, collegeId } });
  }

  if (!user && applicationNumber) {
    if (
      userType === 'admission' &&
      (!admissionPayload ||
        admissionPayload.collegeId !== collegeId ||
        admissionPayload.applicationNumber !== applicationNumber)
    ) {
      return res.status(401).json({ message: 'Invalid admission payment token' });
    }

    admission = await prisma.admissionApplication.findFirst({
      where: { collegeId, applicationNumber }
    });

    if (!admission) {
      return res.status(404).json({ message: 'Admission application not found' });
    }

    resolvedStudentId = `admission:${admission.id}`;
  }

  if (!user && !admission) {
    return res.status(400).json({ message: 'studentId or applicationNumber is required' });
  }

  if (!(user?.email || admission?.email)) {
    return res.status(400).json({ message: 'Student/applicant email required' });
  }

  const reference = `ADM_${Date.now()}`;

  const payment = await prisma.payment.create({
    data: {
      collegeId,
      studentId: resolvedStudentId,
      invoiceId,
      amount: amountValue,
      reference,
      status: 'pending',
      metadata: {
        gateway: 'paystack',
        chargeBreakdown,
        ...(admission
          ? {
              admissionApplicationId: admission.id,
              applicationNumber: admission.applicationNumber
            }
          : {})
      }
    }
  });

  let paymentGatewayResponse;
  try {
    paymentGatewayResponse = await initializePaystackTransaction({
      email: user?.email || admission?.email,
      amountKobo: toKobo(chargeBreakdown.checkoutTotal),
      reference,
      channels: ['card', 'bank', 'mobile_money'],
      callbackUrl:
        userType === 'admission'
          ? resolvePaystackCallbackUrl({ admission: true })
          : resolvePaystackCallbackUrl({ admission: false }),
      metadata: {
        collegeId,
        studentId: resolvedStudentId,
        invoiceId,
        chargeBreakdown,
        applicationNumber: admission?.applicationNumber,
        admissionApplicationId: admission?.id
      }
    });
  } catch (error) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        metadata: {
          ...(payment.metadata || {}),
          initializeFailedAt: new Date().toISOString(),
          initializeError: error?.message || 'Payment init failed'
        }
      }
    });

    return res.status(error.status || 502).json({
      message:
        process.env.NODE_ENV === 'production'
          ? 'Unable to initialize payment right now. Please try again.'
          : error?.message || 'Payment init failed'
    });
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      metadata: {
        ...(payment.metadata || {}),
        accessCode: paymentGatewayResponse?.access_code || null,
        gatewayResponseStatus: paymentGatewayResponse?.status || null
      }
    }
  });

  return res.json({
    ...paymentGatewayResponse,
    chargeBreakdown,
    invoiceAmount: amountValue
  });
};

const createInvoice = async (req, res) => {
  const collegeId = req.collegeId;
  const { studentId, periodLabel, feeItems, totalAmount, invoiceCode } = req.body || {};

  if (!studentId) {
    return res.status(400).json({ message: 'studentId is required' });
  }

  const student = await prisma.student.findFirst({ where: { id: studentId, collegeId } });
  if (!student) {
    return res.status(404).json({ message: 'Student not found' });
  }

  const existingCount = await prisma.feeInvoice.count({ where: { collegeId } });
  const resolvedCode = invoiceCode || `${String(collegeId || 'COL').toUpperCase().slice(0, 4)}-${new Date().getFullYear()}-${String(existingCount + 1).padStart(6, '0')}`;

  const state = computeInvoiceState({
    totalAmount: toAmount(totalAmount),
    amountPaidVerified: 0,
    amountPendingReview: 0
  });

  const created = await prisma.feeInvoice.create({
    data: {
      collegeId,
      studentId,
      invoiceCode: resolvedCode,
      periodLabel: periodLabel || 'Current',
      feeItems: Array.isArray(feeItems) ? feeItems : [],
      totalAmount: state.totalAmount,
      amountPaidVerified: state.amountPaidVerified,
      amountPendingReview: state.amountPendingReview,
      status: state.status
    }
  });

  await Promise.all([
    syncStudentBalance({ collegeId, studentId }),
    syncLegacyFeeAccount({ collegeId, studentId })
  ]);

  await createAuditLog(req, {
    action: 'INVOICE_CREATED',
    entity: 'fee_invoice',
    entityId: created.id,
    metadata: { invoiceCode: created.invoiceCode, studentId, totalAmount: created.totalAmount }
  });

  return res.status(201).json({ invoice: formatInvoice(created) });
};

const getCurrentInvoice = async (req, res) => {
  const collegeId = req.collegeId;
  const studentId = req.user?.userType === 'student' ? req.user.id : req.query.studentId;

  if (!studentId) {
    return res.status(400).json({ message: 'studentId is required' });
  }

  await ensureDefaultPaymentChannels({ collegeId });

  const invoice = await ensureCurrentInvoice({
    collegeId,
    studentId,
    createIfMissing: true
  });

  if (!invoice) {
    return res.status(404).json({ message: 'Invoice not found. Please generate an invoice before paying.' });
  }

  const attempts = await prisma.paymentAttempt.findMany({
    where: {
      collegeId,
      invoiceId: invoice.id
    },
    include: {
      channel: true,
      evidences: true
    },
    orderBy: { createdAt: 'desc' }
  });

  const channels = await prisma.paymentChannel.findMany({
    where: {
      collegeId,
      isActive: true,
      type: { not: 'MOMO_DIRECT' }
    },
    orderBy: { createdAt: 'asc' }
  });

  return res.json({
    invoice,
    outstanding: invoice.outstanding,
    pendingReview: invoice.amountPendingReview,
    history: attempts.map(serializeAttemptForHistory),
    channels,
    summary: {
      totalAmount: invoice.totalAmount,
      amountPaidVerified: invoice.amountPaidVerified,
      amountPendingReview: invoice.amountPendingReview,
      outstanding: invoice.outstanding,
      status: invoice.status,
      paymentState: invoice.paymentState,
      paymentStateLabel: invoice.paymentStateLabel
    }
  });
};

const getInvoiceById = async (req, res) => {
  const collegeId = req.collegeId;
  const invoiceIdentifier = String(req.params.id || '').trim();

  if (!invoiceIdentifier) {
    return res.status(400).json({ message: 'invoice id is required' });
  }

  const where = {
    collegeId,
    OR: [{ id: invoiceIdentifier }, { invoiceCode: invoiceIdentifier }]
  };

  if (req.user?.userType === 'student') {
    where.studentId = req.user.id;
  }

  const invoice = await prisma.feeInvoice.findFirst({ where });

  if (!invoice) {
    return res.status(404).json({ message: 'Invoice not found. Please generate an invoice before paying.' });
  }

  const formatted = formatInvoice(invoice);

  return res.json({
    invoice: formatted,
    outstanding: formatted.outstanding,
    pendingReview: formatted.amountPendingReview,
    totals: {
      totalAmount: formatted.totalAmount,
      amountPaidVerified: formatted.amountPaidVerified,
      amountPendingReview: formatted.amountPendingReview
    }
  });
};

const listChannels = async (req, res) => {
  const collegeId = req.collegeId;
  const mode = String(req.query.mode || '').toUpperCase();
  const type = String(req.query.type || '').toUpperCase();

  await ensureDefaultPaymentChannels({ collegeId });

  const where = {
    collegeId,
    isActive: true,
    type: { not: 'MOMO_DIRECT' }
  };

  if (mode === 'AUTO' || mode === 'MANUAL') {
    where.mode = mode;
  }

  if (type) {
    if (type === 'MOMO_DIRECT') {
      return res.json([]);
    }
    where.type = type;
  }

  const channels = await prisma.paymentChannel.findMany({
    where,
    orderBy: [{ mode: 'asc' }, { createdAt: 'asc' }]
  });

  return res.json(channels);
};

const initiatePaystackPayment = async (req, res) => {
  const collegeId = req.collegeId;
  const { invoiceId, invoiceCode, amount, method } = req.body || {};
  const selectedMethod = normalizePaystackMethod(method);

  if (!amount) {
    return res.status(400).json({ message: 'amount is required' });
  }

  if (req.user?.userType === 'admission' || req.body?.applicationNumber) {
    return initializeAdmissionPayment(req, res);
  }

  if (req.user?.userType !== 'student') {
    return res.status(403).json({ message: 'Only students can initiate this payment route' });
  }

  const studentId = req.user.id;

  const invoice = await resolveInvoiceForRequest({
    collegeId,
    studentId,
    invoiceId,
    invoiceCode,
    allowCreate: true
  });

  if (!invoice) {
    return res.status(404).json({ message: 'Invoice not found. Please generate an invoice before paying.' });
  }

  const amountValue = toAmount(amount);
  if (amountValue <= 0) {
    return res.status(400).json({ message: 'Amount must be greater than zero.' });
  }

  if (amountValue > invoice.outstanding) {
    return res.status(400).json({ message: 'Amount cannot exceed your official outstanding balance.' });
  }
  const chargeBreakdown = buildPaystackChargeBreakdown(amountValue);

  const student = await prisma.student.findFirst({
    where: { id: studentId, collegeId },
    select: {
      id: true,
      email: true,
      indexNo: true,
      applicationNumber: true,
      studentId: true
    }
  });

  if (!student?.email) {
    return res.status(400).json({ message: 'Student email is required for payment initialization.' });
  }

  const paystackChannel = await ensureChannelByType({ collegeId, type: 'PAYSTACK' });
  if (!paystackChannel) {
    return res.status(500).json({ message: 'Paystack channel is not configured for this institution.' });
  }

  const studentIdentifier =
    student?.indexNo ||
    student?.applicationNumber ||
    student?.studentId ||
    student?.id;
  const referenceToken = toReferenceToken(studentIdentifier, 'STUDENT');
  const reference = `PSTK_${referenceToken}_${Date.now()}`;

  const created = await prisma.$transaction(async (tx) => {
    const attempt = await tx.paymentAttempt.create({
      data: {
        collegeId,
        invoiceId: invoice.id,
        channelId: paystackChannel.id,
        amount: amountValue,
        reference,
        status: 'INITIATED',
        submittedBy: studentId,
        method: selectedMethod
      }
    });

    await tx.paymentTransaction.create({
      data: {
        attemptId: attempt.id,
        provider: 'PAYSTACK',
        providerReference: reference,
        payload: {
          stage: 'initialized',
          method: selectedMethod,
          chargeBreakdown
        }
      }
    });

    await upsertLegacyPayment({
      tx,
      collegeId,
      studentId,
      invoiceId: invoice.id,
      amount: amountValue,
      reference,
      status: 'pending',
      channel: 'PAYSTACK',
      metadata: {
        source: 'payment_attempt',
        attemptId: attempt.id,
        invoiceCode: invoice.invoiceCode,
        method: selectedMethod
      }
    });

    return attempt;
  });
  let paystackPayload;
  try {
    const channels = resolvePaystackChannelsForMethod(selectedMethod);
    paystackPayload = await initializePaystackTransaction({
      email: student.email,
      amountKobo: toKobo(chargeBreakdown.checkoutTotal),
      reference,
      channels,
      callbackUrl: resolvePaystackCallbackUrl({ admission: false }),
      metadata: {
        invoiceCode: invoice.invoiceCode,
        studentId,
        studentIdentifier,
        studentIndexNo: student?.indexNo || null,
        studentApplicationNumber: student?.applicationNumber || null,
        institutionId: collegeId,
        invoiceId: invoice.id,
        attemptId: created.id,
        chargeBreakdown
      }
    });
  } catch (error) {
    await prisma.$transaction(async (tx) => {
      await tx.paymentAttempt.update({
        where: { id: created.id },
        data: {
          status: 'FAILED',
          reviewReason: error?.message || 'Payment initialization failed'
        }
      });

      await upsertLegacyPayment({
        tx,
        collegeId,
        studentId,
        invoiceId: invoice.id,
        amount: amountValue,
        reference,
        status: 'failed',
        channel: 'PAYSTACK',
        metadata: {
          source: 'payment_attempt',
          attemptId: created.id,
          error: error?.message || 'Payment initialization failed'
        }
      });
    });

    return res.status(error.status || 502).json({
      message:
        process.env.NODE_ENV === 'production'
          ? 'Unable to initialize payment right now. Please try again.'
          : error?.message || 'Payment init failed'
    });
  }

  await createAuditLog(req, {
    action: 'PAYMENT_ATTEMPT_INITIATED',
    entity: 'payment_attempt',
    entityId: created.id,
    metadata: {
      amount: amountValue,
      invoiceCode: invoice.invoiceCode,
      reference,
      method: selectedMethod
    }
  });

  await notifyStudent({
    collegeId,
    userId: studentId,
    title: 'Payment initialized',
    message: `A payment request of GHS ${amountValue.toFixed(2)} has been initialized.`,
    metadata: {
      invoiceId: invoice.id,
      invoiceCode: invoice.invoiceCode,
      reference,
      amount: amountValue,
      status: 'INITIATED'
    }
  });

  const accountsUsers = await notifyAccountsDesk({
    collegeId,
    message: `New payment initialized: ${reference}`,
    payload: {
      reference,
      studentId,
      amount: amountValue,
      invoiceCode: invoice.invoiceCode,
      status: 'INITIATED'
    }
  });

  emitRealtime(req, {
    collegeId,
    event: 'payments:pending',
    payload: {
      reference,
      amount: amountValue,
      studentId,
      invoiceId: invoice.id,
      status: 'INITIATED'
    },
    userIds: [studentId, ...accountsUsers]
  });

  return res.json({
    ...paystackPayload,
    paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY || null,
    reference,
    attemptId: created.id,
    invoiceId: invoice.id,
    invoiceCode: invoice.invoiceCode,
    invoiceAmount: amountValue,
    chargeBreakdown,
    checkoutMethod: selectedMethod,
    channelLock: resolvePaystackChannelsForMethod(selectedMethod)
  });
};

const submitProof = async (req, res) => {
  const collegeId = req.collegeId;
  const {
    invoiceId,
    invoiceCode,
    channelId,
    amount,
    reference,
    paidAt,
    fileUrl,
    payerPhone,
    bankName,
    notes
  } = req.body || {};

  const amountValue = toAmount(amount);
  if (!invoiceId && !invoiceCode) {
    return res.status(400).json({ message: 'invoiceId or invoiceCode is required' });
  }
  if (!channelId) {
    return res.status(400).json({ message: 'channelId is required' });
  }
  if (amountValue <= 0) {
    return res.status(400).json({ message: 'Amount must be greater than zero.' });
  }
  if (!reference || !String(reference).trim()) {
    return res.status(400).json({ message: 'reference is required' });
  }

  const studentId = req.user?.userType === 'student' ? req.user.id : req.body?.studentId;
  const invoice = await resolveInvoiceForRequest({
    collegeId,
    studentId,
    invoiceId,
    invoiceCode,
    allowCreate: false
  });

  if (!invoice) {
    return res.status(404).json({ message: 'Invoice not found. Please generate an invoice before paying.' });
  }

  if (studentId && invoice.studentId !== studentId) {
    return res.status(403).json({ message: 'You can only submit proof for your own invoice.' });
  }

  const channel = await prisma.paymentChannel.findFirst({
    where: {
      id: channelId,
      collegeId,
      isActive: true,
      type: 'BANK_TELLER'
    }
  });

  if (!channel) {
    return res.status(400).json({ message: 'Invalid payment channel for manual proof submission.' });
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayCount = await prisma.paymentAttempt.count({
    where: {
      invoiceId: invoice.id,
      createdAt: { gte: todayStart },
      channel: { mode: 'MANUAL' }
    }
  });

  if (todayCount >= 3) {
    return res.status(429).json({
      message: "You've submitted too many proofs today. Please try again tomorrow or contact Accounts."
    });
  }

  const normalizedReference = String(reference).trim();
  const duplicateReference = await prisma.paymentEvidence.findFirst({
    where: {
      reference: {
        equals: normalizedReference,
        mode: 'insensitive'
      },
      paymentAttempt: {
        collegeId
      }
    }
  });

  if (duplicateReference) {
    return res.status(409).json({
      message: 'This reference has already been submitted. Please check and try again.'
    });
  }

  const parsedPaidAt = toDate(paidAt);

  const submission = await prisma.$transaction(async (tx) => {
    const nextInvoiceState = computeInvoiceState({
      ...invoice,
      amountPendingReview: toAmount(invoice.amountPendingReview) + amountValue
    });

    const attempt = await tx.paymentAttempt.create({
      data: {
        collegeId,
        invoiceId: invoice.id,
        channelId: channel.id,
        amount: amountValue,
        reference: normalizedReference,
        status: 'UNDER_REVIEW',
        submittedBy: req.user?.id || invoice.studentId,
        method: channel.type
      }
    });

    const evidence = await tx.paymentEvidence.create({
      data: {
        attemptId: attempt.id,
        type: 'BANK_SLIP',
        fileUrl: fileUrl || null,
        reference: normalizedReference,
        payerPhone: payerPhone || null,
        bankName: bankName || channel.bankName || null,
        notes: notes || null,
        paidAt: parsedPaidAt
      }
    });

    const updatedInvoice = await tx.feeInvoice.update({
      where: { id: invoice.id },
      data: {
        amountPendingReview: nextInvoiceState.amountPendingReview,
        status: nextInvoiceState.status
      }
    });

    await upsertLegacyPayment({
      tx,
      collegeId,
      studentId: invoice.studentId,
      invoiceId: invoice.id,
      amount: amountValue,
      reference: normalizedReference,
      status: 'pending',
      channel: channel.type,
      metadata: {
        source: 'manual_proof',
        attemptId: attempt.id,
        invoiceCode: invoice.invoiceCode
      }
    });

    return {
      attempt,
      evidence,
      invoice: formatInvoice(updatedInvoice)
    };
  });

  await createAuditLog(req, {
    action: 'PAYMENT_PROOF_SUBMITTED',
    entity: 'payment_attempt',
    entityId: submission.attempt.id,
    metadata: {
      invoiceId: invoice.id,
      invoiceCode: invoice.invoiceCode,
      amount: amountValue,
      reference: normalizedReference,
      channel: channel.type
    }
  });

  await notifyStudent({
    collegeId,
    userId: invoice.studentId,
    title: 'Payment under review',
    message: 'Your payment proof has been submitted and is under review.',
    metadata: {
      attemptId: submission.attempt.id,
      invoiceId: invoice.id,
      invoiceCode: invoice.invoiceCode,
      amount: amountValue,
      reference: normalizedReference,
      status: 'UNDER_REVIEW'
    }
  });

  const accountsUsers = await notifyAccountsDesk({
    collegeId,
    message: `Payment proof submitted: ${normalizedReference}`,
    payload: {
      attemptId: submission.attempt.id,
      invoiceId: invoice.id,
      invoiceCode: invoice.invoiceCode,
      studentId: invoice.studentId,
      amount: amountValue,
      reference: normalizedReference,
      status: 'UNDER_REVIEW'
    }
  });

  emitRealtime(req, {
    collegeId,
    event: 'payments:under_review',
    payload: {
      attemptId: submission.attempt.id,
      invoiceId: invoice.id,
      reference: normalizedReference,
      amount: amountValue,
      studentId: invoice.studentId,
      status: 'UNDER_REVIEW'
    },
    userIds: [invoice.studentId, ...accountsUsers]
  });

  return res.status(201).json({
    attempt: serializeAttemptForHistory({
      ...submission.attempt,
      channel,
      evidences: [submission.evidence]
    }),
    invoice: submission.invoice
  });
};
const lookupDirectApiMatch = async ({ attempt, channel, invoiceCode }) => {
  const apiConfig = channel.apiConfig || {};
  const lookupUrl = apiConfig.lookupUrl || apiConfig.url;
  if (!lookupUrl) return { matched: false, reason: 'lookup_not_configured' };

  const method = String(apiConfig.method || 'POST').toUpperCase();
  const headers = {
    'Content-Type': 'application/json',
    ...(apiConfig.headers && typeof apiConfig.headers === 'object' ? apiConfig.headers : {})
  };

  const payload = {
    reference: attempt.reference,
    amount: toAmount(attempt.amount),
    invoiceCode,
    submittedAt: attempt.submittedAt
  };

  const response = await fetch(lookupUrl, {
    method,
    headers,
    body: method === 'GET' ? undefined : JSON.stringify(payload)
  });

  if (!response.ok) {
    return { matched: false, reason: `lookup_failed_${response.status}` };
  }

  const result = await response.json();
  const statusValue = String(result?.status || '').toLowerCase();

  const matched =
    result?.match === true ||
    result?.verified === true ||
    statusValue === 'success' ||
    statusValue === 'verified' ||
    statusValue === 'completed';

  return {
    matched,
    payload: result,
    reason: matched ? null : 'not_found'
  };
};

const confirmAttempt = async (req, res) => {
  const collegeId = req.collegeId;
  const attemptId = req.params.attemptId || req.body?.attemptId;

  if (!attemptId) {
    return res.status(400).json({ message: 'attemptId is required' });
  }

  const attempt = await prisma.paymentAttempt.findFirst({
    where: {
      id: attemptId,
      collegeId
    },
    include: {
      invoice: true,
      channel: true,
      evidences: true
    }
  });

  if (!attempt) {
    return res.status(404).json({ message: 'Payment attempt not found' });
  }

  if (!['BANK_API', 'MOMO_API'].includes(attempt.channel?.type)) {
    return res.json({
      confirmed: false,
      status: attempt.status,
      message: 'Human verification required for this channel.',
      attempt: serializeAttemptForHistory(attempt),
      invoice: formatInvoice(attempt.invoice)
    });
  }

  const lookup = await lookupDirectApiMatch({
    attempt,
    channel: attempt.channel,
    invoiceCode: attempt.invoice?.invoiceCode
  });

  if (!lookup.matched) {
    return res.json({
      confirmed: false,
      status: attempt.status,
      reason: lookup.reason,
      attempt: serializeAttemptForHistory(attempt),
      invoice: formatInvoice(attempt.invoice)
    });
  }

  const result = await applyVerifiedPayment({
    attemptId: attempt.id,
    verifiedStatus: 'AUTO_VERIFIED',
    provider: attempt.channel.type === 'BANK_API' ? 'BANK_API' : 'MOMO_API',
    providerReference: attempt.reference,
    payload: lookup.payload || {}
  });

  await createAuditLog(req, {
    action: 'PAYMENT_AUTO_VERIFIED',
    entity: 'payment_attempt',
    entityId: attempt.id,
    metadata: {
      provider: attempt.channel.type,
      reference: attempt.reference,
      alreadyApplied: Boolean(result?.alreadyApplied)
    }
  });

  return res.json({
    confirmed: true,
    status: result.attempt.status,
    attempt: serializeAttemptForHistory({
      ...attempt,
      ...result.attempt
    }),
    invoice: result.invoice
  });
};

const getAttemptByReference = async (req, res) => {
  const collegeId = req.collegeId;
  const reference = req.params.reference;

  if (!reference) {
    return res.status(400).json({ message: 'reference is required' });
  }

  const attempt = await prisma.paymentAttempt.findFirst({
    where: {
      collegeId,
      reference
    },
    include: {
      invoice: true,
      channel: true,
      evidences: true
    }
  });

  if (!attempt) {
    return res.status(404).json({ message: 'Payment attempt not found' });
  }

  if (req.user?.userType === 'student' && attempt.invoice?.studentId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  return res.json({
    attempt: serializeAttemptForHistory(attempt),
    invoice: formatInvoice(attempt.invoice)
  });
};

const cancelAttemptByReference = async (req, res) => {
  const collegeId = req.collegeId;
  const reference = String(req.params.reference || '').trim();
  const requestedReason = String(req.body?.reason || '').trim();

  if (!reference) {
    return res.status(400).json({ message: 'reference is required' });
  }

  if (req.user?.userType !== 'student') {
    return res.status(403).json({ message: 'Only students can cancel initiated payments' });
  }

  const attempt = await prisma.paymentAttempt.findFirst({
    where: { collegeId, reference },
    include: {
      invoice: true,
      channel: true,
      evidences: true
    }
  });

  if (!attempt) {
    return res.status(404).json({ message: 'Payment attempt not found' });
  }

  if (attempt.invoice?.studentId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  if (VERIFIED_ATTEMPT_STATUSES.includes(attempt.status)) {
    return res.status(409).json({
      message: 'This payment has already been verified and cannot be cancelled.',
      attempt: serializeAttemptForHistory(attempt),
      invoice: formatInvoice(attempt.invoice)
    });
  }

  if (attempt.status === 'FAILED' || attempt.status === 'REJECTED' || attempt.status === 'CANCELLED') {
    return res.json({
      attempt: serializeAttemptForHistory(attempt),
      invoice: formatInvoice(attempt.invoice),
      reason: attempt.reviewReason || null
    });
  }

  if (attempt.status !== 'INITIATED') {
    return res.json({
      attempt: serializeAttemptForHistory(attempt),
      invoice: formatInvoice(attempt.invoice),
      reason: attempt.reviewReason || 'Payment can no longer be cancelled from checkout.'
    });
  }

  const cancelReason = requestedReason || 'Payment cancelled by student before completion.';

  const cancellationResult = await prisma.$transaction(async (tx) => {
    const updated = await tx.paymentAttempt.updateMany({
      where: {
        id: attempt.id,
        status: 'INITIATED'
      },
      data: {
        status: 'CANCELLED',
        reviewedAt: new Date(),
        reviewReason: cancelReason
      }
    });

    if (updated.count === 0) {
      const latestAttempt = await tx.paymentAttempt.findFirst({
        where: { id: attempt.id },
        include: {
          invoice: true,
          channel: true,
          evidences: true
        }
      });
      return {
        cancelled: false,
        attempt: latestAttempt
      };
    }

    await upsertLegacyPayment({
      tx,
      collegeId: attempt.collegeId,
      studentId: attempt.invoice.studentId,
      invoiceId: attempt.invoiceId,
      amount: attempt.amount,
      reference: attempt.reference || reference,
      status: 'failed',
      channel: attempt.channel?.type || 'PAYSTACK',
      metadata: {
        source: 'payment_cancelled',
        attemptId: attempt.id,
        reason: cancelReason
      }
    });

    const latestAttempt = await tx.paymentAttempt.findFirst({
      where: { id: attempt.id },
      include: {
        invoice: true,
        channel: true,
        evidences: true
      }
    });

    return {
      cancelled: true,
      attempt: latestAttempt
    };
  });

  if (!cancellationResult.cancelled) {
    return res.json({
      attempt: serializeAttemptForHistory(cancellationResult.attempt || attempt),
      invoice: formatInvoice((cancellationResult.attempt || attempt).invoice),
      reason:
        cancellationResult.attempt?.reviewReason ||
        'Payment was updated before cancellation could be completed.'
    });
  }

  await createAuditLog(req, {
    action: 'PAYMENT_ATTEMPT_CANCELLED',
    entity: 'payment_attempt',
    entityId: attempt.id,
    metadata: {
      reference,
      invoiceId: attempt.invoiceId,
      amount: attempt.amount,
      reason: cancelReason
    }
  });

  await notifyStudent({
    collegeId: attempt.collegeId,
    userId: attempt.invoice?.studentId,
    title: 'Payment cancelled',
    message: `Payment ${reference} was cancelled.`,
    metadata: {
      reference,
      attemptId: attempt.id,
      invoiceId: attempt.invoiceId,
      amount: attempt.amount,
      status: 'CANCELLED',
      reason: cancelReason
    }
  });

  const accountsUsers = await notifyAccountsDesk({
    collegeId: attempt.collegeId,
    message: `Payment cancelled: ${reference}`,
    payload: {
      reference,
      attemptId: attempt.id,
      invoiceId: attempt.invoiceId,
      studentId: attempt.invoice?.studentId,
      amount: attempt.amount,
      status: 'CANCELLED',
      reason: cancelReason
    }
  });

  emitRealtime(req, {
    collegeId: attempt.collegeId,
    event: 'payments:updated',
    payload: {
      attemptId: attempt.id,
      reference,
      invoiceId: attempt.invoiceId,
      studentId: attempt.invoice?.studentId,
      amount: attempt.amount,
      status: 'CANCELLED',
      reason: cancelReason
    },
    userIds: [attempt.invoice?.studentId, ...accountsUsers].filter(Boolean)
  });

  return res.json({
    attempt: serializeAttemptForHistory(cancellationResult.attempt || attempt),
    invoice: formatInvoice((cancellationResult.attempt || attempt).invoice),
    reason: cancelReason
  });
};

const listPaymentHistory = async (req, res) => {
  const collegeId = req.collegeId;
  const studentId = req.user?.userType === 'student' ? req.user.id : req.query.studentId;
  const filter = String(req.query.filter || 'all').toLowerCase();

  const where = {
    collegeId
  };

  if (studentId) {
    where.invoice = { studentId };
  }

  if (filter === 'verified') {
    where.status = { in: VERIFIED_FILTER_STATUSES };
  }
  if (filter === 'under_review') {
    where.status = 'UNDER_REVIEW';
  }
  if (filter === 'rejected') {
    where.status = 'REJECTED';
  }

  const attempts = await prisma.paymentAttempt.findMany({
    where,
    include: {
      channel: true,
      evidences: true,
      invoice: true
    },
    orderBy: { createdAt: 'desc' }
  });

  return res.json({
    items: attempts.map(serializeAttemptForHistory)
  });
};

const listPayments = async (req, res) => {
  const collegeId = req.collegeId;

  const where = { collegeId };
  if (req.user?.userType === 'student') {
    where.invoice = { studentId: req.user.id };
  }

  const attempts = await prisma.paymentAttempt.findMany({
    where,
    include: {
      channel: true,
      evidences: true,
      invoice: {
        include: {
          student: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const payload = attempts.map((attempt) => {
    const historyItem = serializeAttemptForHistory(attempt);
    const student = attempt.invoice?.student;
    const studentName = `${student?.firstName || ''} ${student?.lastName || ''}`.trim() || 'Student';
    const indexNo = student?.indexNo || student?.applicationNumber || student?.studentId || attempt.invoice?.studentId;

    return {
      id: attempt.id,
      student: studentName,
      indexNo,
      amount: historyItem.amount,
      method: attempt.channel?.label || 'Payment',
      channel: attempt.channel?.type || 'PAYMENT',
      channelLabel: attempt.channel?.label || 'Payment',
      status: normalizeAttemptStatusForLegacy(attempt.status),
      rawStatus: attempt.status,
      date: attempt.createdAt ? new Date(attempt.createdAt).toISOString().slice(0, 10) : '',
      receipt: historyItem.reference || attempt.reference || attempt.id,
      reference: historyItem.reference || attempt.reference || attempt.id,
      createdAt: attempt.createdAt
    };
  });

  return res.json(payload);
};

const recordPayment = async (req, res) => {
  if (req.user?.userType !== 'admin') {
    return res.status(403).json({ message: 'Only admins can record manual payments' });
  }

  const collegeId = req.collegeId;
  const { studentId, indexNo, amount, method } = req.body || {};

  if (!amount) {
    return res.status(400).json({ message: 'amount is required' });
  }

  let student = null;
  if (studentId) {
    student = await prisma.student.findFirst({ where: { collegeId, id: studentId } });
  }
  if (!student && indexNo) {
    student = await prisma.student.findFirst({ where: { collegeId, indexNo } });
  }

  if (!student) {
    return res.status(404).json({ message: 'Student not found' });
  }

  const invoice = await ensureCurrentInvoice({
    collegeId,
    studentId: student.id,
    createIfMissing: true
  });

  if (!invoice) {
    return res.status(404).json({ message: 'Invoice not found. Please generate an invoice before paying.' });
  }

  const methodValue = String(method || 'Bank').toLowerCase();
  if (methodValue.includes('momo')) {
    return res.status(400).json({ message: 'MoMo Direct / College MoMo has been removed. Use bank payment instead.' });
  }
  const channelType = 'BANK_TELLER';
  const channel = await ensureChannelByType({ collegeId, type: channelType });

  if (!channel) {
    return res.status(500).json({ message: 'Unable to resolve manual channel for payment.' });
  }

  const amountValue = toAmount(amount);
  const reference = `MANUAL_${Date.now()}_${Math.round(Math.random() * 99999)}`;

  const attempt = await prisma.paymentAttempt.create({
    data: {
      collegeId,
      invoiceId: invoice.id,
      channelId: channel.id,
      amount: amountValue,
      reference,
      status: 'UNDER_REVIEW',
      submittedBy: req.user?.id,
      method: method || channel.label
    }
  });

  await prisma.paymentEvidence.create({
    data: {
      attemptId: attempt.id,
      type: 'BANK_SLIP',
      reference,
      notes: 'Recorded by accounts office'
    }
  });

  const verified = await applyVerifiedPayment({
    attemptId: attempt.id,
    verifiedStatus: 'MANUAL_VERIFIED',
    provider: 'MANUAL',
    providerReference: reference,
    verifiedByAdminId: req.user?.id,
    payload: {
      source: 'record_payment'
    }
  });

  await notifyStudent({
    collegeId,
    userId: student.id,
    title: 'Payment verified',
    message: `Your payment of GHS ${amountValue.toFixed(2)} has been verified.`,
    metadata: {
      attemptId: attempt.id,
      reference,
      amount: amountValue
    }
  });

  return res.status(201).json({
    attemptId: attempt.id,
    reference,
    status: verified.attempt.status,
    invoice: verified.invoice
  });
};

const updatePaymentStatus = async (req, res) => {
  if (req.user?.userType !== 'admin') {
    return res.status(403).json({ message: 'Only admins can update payment status' });
  }

  const collegeId = req.collegeId;
  const { id } = req.params;
  const { status } = req.body || {};

  if (!status) {
    return res.status(400).json({ message: 'status is required' });
  }

  const payment = await prisma.payment.findFirst({ where: { id, collegeId } });
  if (!payment) {
    return res.status(404).json({ message: 'Payment not found' });
  }

  const attempt = payment.reference
    ? await prisma.paymentAttempt.findFirst({
        where: {
          collegeId,
          reference: payment.reference
        }
      })
    : null;

  const normalized = String(status).toLowerCase();

  if (attempt && (normalized === 'completed' || normalized === 'success')) {
    await applyVerifiedPayment({
      attemptId: attempt.id,
      verifiedStatus: 'MANUAL_VERIFIED',
      provider: 'MANUAL',
      providerReference: attempt.reference,
      verifiedByAdminId: req.user?.id,
      payload: { source: 'legacy_update_status' }
    });
  }

  if (attempt && (normalized === 'rejected' || normalized === 'failed')) {
    if (attempt.status === 'UNDER_REVIEW') {
      await rejectPaymentAttempt({
        attemptId: attempt.id,
        reason: 'Marked rejected by admin status update'
      });
    } else if (!VERIFIED_ATTEMPT_STATUSES.includes(attempt.status)) {
      await prisma.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: 'FAILED',
          reviewedAt: new Date(),
          reviewReason: 'Marked failed by admin status update'
        }
      });
    }
  }

  const nextStatus =
    normalized === 'completed' ? 'success' : normalized === 'rejected' ? 'failed' : normalized;

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: nextStatus }
  });

  return res.json({ success: true });
};
const verifySignature = (req) => {
  return verifyPaystackWebhookSignature({
    rawBody: req.rawBody,
    signature: req.header('x-paystack-signature')
  });
};

const processPaystackSuccessAttempt = async ({ req, attempt, reference, eventData }) => {
  const result = await applyVerifiedPayment({
    attemptId: attempt.id,
    verifiedStatus: 'AUTO_VERIFIED',
    provider: 'PAYSTACK',
    providerReference: reference,
    payload: eventData || {}
  });

  await createAuditLog(req, {
    action: 'PAYMENT_AUTO_VERIFIED',
    entity: 'payment_attempt',
    entityId: attempt.id,
    collegeId: attempt.collegeId,
    metadata: {
      reference,
      provider: 'PAYSTACK',
      alreadyApplied: Boolean(result?.alreadyApplied)
    }
  });

  const studentId = attempt.invoice?.studentId;
  if (studentId) {
    await notifyStudent({
      collegeId: attempt.collegeId,
      userId: studentId,
      title: 'Payment confirmed',
      message: `Payment ${reference} is verified.`,
      metadata: {
        reference,
        attemptId: attempt.id,
        invoiceId: attempt.invoiceId,
        status: result.attempt.status
      }
    });
  }

  const accountsUsers = await notifyAccountsDesk({
    collegeId: attempt.collegeId,
    message: `Payment ${reference} verified automatically`,
    payload: {
      reference,
      attemptId: attempt.id,
      invoiceId: attempt.invoiceId,
      amount: attempt.amount,
      status: result.attempt.status
    }
  });

  emitRealtime(req, {
    collegeId: attempt.collegeId,
    event: 'payments:updated',
    payload: {
      attemptId: attempt.id,
      reference,
      invoiceId: attempt.invoiceId,
      studentId,
      amount: attempt.amount,
      status: result.attempt.status
    },
    userIds: studentId ? [studentId, ...accountsUsers] : accountsUsers
  });

  return result;
};

const processLegacyAdmissionWebhook = async ({ reference, event, eventData }) => {
  const payment = await prisma.payment.findFirst({ where: { reference } });
  if (!payment) return false;

  const status = event === 'charge.success' ? 'success' : 'failed';

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status,
      channel: eventData?.channel || payment.channel,
      metadata: {
        ...(payment.metadata || {}),
        gatewayEvent: event,
        gatewayStatus: eventData?.status || null
      },
      paidAt: eventData?.paid_at ? new Date(eventData.paid_at) : payment.paidAt
    }
  });

  await syncAdmissionPaymentStatus({ paymentRecord: updated, status: updated.status });

  return true;
};

const handleWebhook = async (req, res) => {
  if (!verifySignature(req)) {
    return res.status(401).json({ message: 'Invalid signature' });
  }

  const event = req.body;
  if (event.event !== 'charge.success' && event.event !== 'charge.failed') {
    return res.json({ received: true });
  }

  const reference = event.data?.reference;
  if (!reference) {
    return res.json({ received: true });
  }

  let verifiedData = event.data;
  try {
    const verified = await verifyPaystackTransaction(reference);
    if (verified) {
      verifiedData = verified;
    }
  } catch (error) {
    await trackEvent(req, {
      module: 'payments',
      action: 'webhook_verify',
      entity: 'payment_attempt',
      entityId: reference,
      status: 'failed',
      metadata: { message: error?.message || 'Unable to verify webhook transaction' }
    });
  }

  const paymentTransaction = await prisma.paymentTransaction.findFirst({
    where: {
      provider: 'PAYSTACK',
      providerReference: reference
    },
    include: {
      paymentAttempt: {
        include: {
          invoice: true,
          channel: true,
          evidences: true
        }
      }
    }
  });

  const attempt = paymentTransaction?.paymentAttempt ||
    (await prisma.paymentAttempt.findFirst({
      where: { reference },
      include: { invoice: true, channel: true, evidences: true }
    }));

  if (!attempt) {
    await processLegacyAdmissionWebhook({
      reference,
      event: event.event,
      eventData: verifiedData
    });
    return res.json({ received: true });
  }

  if (event.event === 'charge.success') {
    await processPaystackSuccessAttempt({
      req,
      attempt,
      reference,
      eventData: verifiedData
    });
  } else {
    const failureReason =
      verifiedData?.gateway_response ||
      verifiedData?.message ||
      'Gateway payment failed';

    if (!VERIFIED_ATTEMPT_STATUSES.includes(attempt.status)) {
      await prisma.$transaction(async (tx) => {
        await tx.paymentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: 'FAILED',
            reviewedAt: new Date(),
            reviewReason: failureReason
          }
        });

        await upsertLegacyPayment({
          tx,
          collegeId: attempt.collegeId,
          studentId: attempt.invoice.studentId,
          invoiceId: attempt.invoiceId,
          amount: attempt.amount,
          reference: attempt.reference || reference,
          status: 'failed',
          channel: attempt.channel?.type || 'PAYSTACK',
          metadata: {
            source: 'payment_attempt',
            attemptId: attempt.id,
            gatewayEvent: event.event
          }
        });
      });
    }

    await notifyStudent({
      collegeId: attempt.collegeId,
      userId: attempt.invoice.studentId,
      title: 'Payment failed',
      message: `Payment ${reference} failed: ${failureReason}`,
      metadata: {
        reference,
        attemptId: attempt.id,
        invoiceId: attempt.invoiceId,
        status: 'FAILED',
        reason: failureReason
      }
    });

    const accountsUsers = await notifyAccountsDesk({
      collegeId: attempt.collegeId,
      message: `Payment failed: ${reference}`,
      payload: {
        reference,
        attemptId: attempt.id,
        invoiceId: attempt.invoiceId,
        studentId: attempt.invoice?.studentId,
        amount: attempt.amount,
        status: 'FAILED',
        reason: failureReason
      }
    });

    emitRealtime(req, {
      collegeId: attempt.collegeId,
      event: 'payments:updated',
      payload: {
        attemptId: attempt.id,
        reference,
        invoiceId: attempt.invoiceId,
        studentId: attempt.invoice?.studentId,
        amount: attempt.amount,
        status: 'FAILED',
        reason: failureReason
      },
      userIds: [attempt.invoice?.studentId, ...accountsUsers].filter(Boolean)
    });
  }

  return res.json({ received: true });
};

const getAdminPaymentsWhere = ({ collegeId, query = {}, statuses = [] }) => {
  const where = {
    collegeId,
    status: statuses.length > 0 ? { in: statuses } : undefined
  };

  if (query.status) {
    where.status = String(query.status).toUpperCase();
  }

  const search = String(query.q || query.search || '').trim();
  if (search) {
    where.OR = [
      { reference: { contains: search, mode: 'insensitive' } },
      { invoice: { invoiceCode: { contains: search, mode: 'insensitive' } } },
      {
        invoice: {
          student: {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { indexNo: { contains: search, mode: 'insensitive' } },
              { applicationNumber: { contains: search, mode: 'insensitive' } }
            ]
          }
        }
      }
    ];
  }

  if (query.channel) {
    where.channel = { type: String(query.channel).toUpperCase() };
  }

  const studentFilters = [];
  const normalizedStatus = String(query.studentStatus || '').trim().toLowerCase();
  if (normalizedStatus) {
    if (normalizedStatus === 'admitted') {
      studentFilters.push({
        OR: [
          { admissionStatus: { equals: 'admitted', mode: 'insensitive' } },
          { status: { equals: 'admitted', mode: 'insensitive' } }
        ]
      });
    } else if (normalizedStatus === 'active') {
      studentFilters.push({
        status: { equals: 'active', mode: 'insensitive' }
      });
    } else if (normalizedStatus === 'graduated') {
      studentFilters.push({
        OR: [
          { admissionStatus: { equals: 'graduated', mode: 'insensitive' } },
          { status: { equals: 'graduated', mode: 'insensitive' } }
        ]
      });
    } else {
      studentFilters.push({
        OR: [
          { admissionStatus: { equals: normalizedStatus, mode: 'insensitive' } },
          { status: { equals: normalizedStatus, mode: 'insensitive' } }
        ]
      });
    }
  }

  const level = String(query.level || '').trim();
  if (level) {
    studentFilters.push({
      OR: [
        { level: { contains: level, mode: 'insensitive' } },
        { year: { contains: level, mode: 'insensitive' } }
      ]
    });
  }

  const hall = String(query.hall || '').trim();
  if (hall) {
    studentFilters.push({
      hall: { contains: hall, mode: 'insensitive' }
    });
  }

  if (studentFilters.length > 0) {
    where.invoice = {
      student: {
        AND: studentFilters
      }
    };
  }

  return where;
};

const listAdminPendingPayments = async (req, res) => {
  const collegeId = req.collegeId;

  const where = getAdminPaymentsWhere({
    collegeId,
    query: req.query,
    statuses: ['UNDER_REVIEW']
  });

  const items = await prisma.paymentAttempt.findMany({
    where,
    include: {
      invoice: {
        include: {
          student: true
        }
      },
      channel: true,
      evidences: true,
      transactions: true
    },
    orderBy: { submittedAt: 'desc' }
  });

  return res.json({
    items: items.map(serializeAttemptForAdmin)
  });
};

const listAdminCollectedPayments = async (req, res) => {
  const collegeId = req.collegeId;
  const where = getAdminPaymentsWhere({
    collegeId,
    query: req.query,
    statuses: VERIFIED_FILTER_STATUSES
  });

  const items = await prisma.paymentAttempt.findMany({
    where,
    include: {
      invoice: {
        include: {
          student: true
        }
      },
      channel: true,
      evidences: true,
      transactions: true
    },
    orderBy: { reviewedAt: 'desc' }
  });

  return res.json({
    items: items.map(serializeAttemptForAdmin)
  });
};

const listAdminRejectedPayments = async (req, res) => {
  const collegeId = req.collegeId;
  const where = getAdminPaymentsWhere({
    collegeId,
    query: req.query,
    statuses: ['REJECTED']
  });

  const items = await prisma.paymentAttempt.findMany({
    where,
    include: {
      invoice: {
        include: {
          student: true
        }
      },
      channel: true,
      evidences: true,
      transactions: true
    },
    orderBy: { reviewedAt: 'desc' }
  });

  return res.json({
    items: items.map(serializeAttemptForAdmin)
  });
};
const getAdminPaymentDetails = async (req, res) => {
  const collegeId = req.collegeId;
  const attemptId = req.params.attemptId;

  const attempt = await prisma.paymentAttempt.findFirst({
    where: {
      id: attemptId,
      collegeId
    },
    include: {
      invoice: {
        include: {
          student: true
        }
      },
      channel: true,
      evidences: true,
      transactions: true
    }
  });

  if (!attempt) {
    return res.status(404).json({ message: 'Payment attempt not found' });
  }

  return res.json({
    item: serializeAttemptForAdmin(attempt)
  });
};

const verifyAdminPaymentAttempt = async (req, res) => {
  const collegeId = req.collegeId;
  const attemptId = req.params.attemptId;
  const { confirmed, notes } = req.body || {};

  if (confirmed !== true) {
    return res.status(400).json({ message: 'You must confirm payment receipt before verification.' });
  }

  const attempt = await prisma.paymentAttempt.findFirst({
    where: {
      id: attemptId,
      collegeId
    },
    include: {
      invoice: true,
      channel: true
    }
  });

  if (!attempt) {
    return res.status(404).json({ message: 'Payment attempt not found' });
  }

  const result = await applyVerifiedPayment({
    attemptId,
    verifiedStatus: 'MANUAL_VERIFIED',
    provider: 'MANUAL',
    providerReference: attempt.reference,
    verifiedByAdminId: req.user?.id,
    payload: {
      notes: notes || null,
      source: 'admin_verify'
    },
    reviewReason: notes || null
  });

  await createAuditLog(req, {
    action: 'PAYMENT_MANUAL_VERIFIED',
    entity: 'payment_attempt',
    entityId: attemptId,
    metadata: {
      amount: attempt.amount,
      reference: attempt.reference,
      notes: notes || null,
      alreadyApplied: Boolean(result?.alreadyApplied)
    }
  });

  await notifyStudent({
    collegeId,
    userId: attempt.invoice?.studentId,
    title: 'Payment verified',
    message: 'Your payment has been verified by Accounts.',
    metadata: {
      attemptId,
      reference: attempt.reference,
      status: 'MANUAL_VERIFIED'
    }
  });

  const accountsUsers = await notifyAccountsDesk({
    collegeId,
    message: `Payment verified: ${attempt.reference || attemptId}`,
    payload: {
      attemptId,
      reference: attempt.reference,
      amount: attempt.amount,
      status: 'MANUAL_VERIFIED'
    }
  });

  emitRealtime(req, {
    collegeId,
    event: 'payments:updated',
    payload: {
      attemptId,
      invoiceId: attempt.invoiceId,
      reference: attempt.reference,
      studentId: attempt.invoice?.studentId,
      amount: attempt.amount,
      status: 'MANUAL_VERIFIED'
    },
    userIds: [attempt.invoice?.studentId, ...accountsUsers].filter(Boolean)
  });

  return res.json({
    message: 'Payment verified. Student balance updated and they get notified.',
    item: {
      attemptId,
      status: result.attempt.status,
      invoice: result.invoice
    }
  });
};

const rejectAdminPaymentAttempt = async (req, res) => {
  const collegeId = req.collegeId;
  const attemptId = req.params.attemptId;
  const reason = String(req.body?.reason || '').trim();

  if (!reason) {
    return res.status(400).json({ message: 'Rejection reason is required.' });
  }

  const attempt = await prisma.paymentAttempt.findFirst({
    where: {
      id: attemptId,
      collegeId
    },
    include: {
      invoice: true,
      channel: true
    }
  });

  if (!attempt) {
    return res.status(404).json({ message: 'Payment attempt not found' });
  }

  const result = await rejectPaymentAttempt({
    attemptId,
    reason
  });

  await createAuditLog(req, {
    action: 'PAYMENT_REJECTED',
    entity: 'payment_attempt',
    entityId: attemptId,
    metadata: {
      amount: attempt.amount,
      reference: attempt.reference,
      reason
    }
  });

  await notifyStudent({
    collegeId,
    userId: attempt.invoice?.studentId,
    title: 'Payment rejected',
    message: `Rejected: ${reason}`,
    metadata: {
      attemptId,
      reference: attempt.reference,
      reason,
      status: 'REJECTED'
    }
  });

  const accountsUsers = await notifyAccountsDesk({
    collegeId,
    message: `Payment rejected: ${attempt.reference || attemptId}`,
    payload: {
      attemptId,
      reference: attempt.reference,
      amount: attempt.amount,
      status: 'REJECTED',
      reason
    }
  });

  emitRealtime(req, {
    collegeId,
    event: 'payments:updated',
    payload: {
      attemptId,
      invoiceId: attempt.invoiceId,
      reference: attempt.reference,
      studentId: attempt.invoice?.studentId,
      amount: attempt.amount,
      status: 'REJECTED',
      reason
    },
    userIds: [attempt.invoice?.studentId, ...accountsUsers].filter(Boolean)
  });

  return res.json({
    message: 'Payment rejected. Student notified.',
    item: {
      attemptId,
      status: result.attempt.status,
      invoice: result.invoice,
      reason
    }
  });
};

const adminPaymentsSummary = async (req, res) => {
  const collegeId = req.collegeId;

  const [verified, pending, outstandingAgg, recentActivity] = await Promise.all([
    prisma.paymentAttempt.aggregate({
      where: {
        collegeId,
        status: { in: VERIFIED_FILTER_STATUSES }
      },
      _sum: { amount: true },
      _count: { _all: true }
    }),
    prisma.paymentAttempt.aggregate({
      where: {
        collegeId,
        status: 'UNDER_REVIEW'
      },
      _sum: { amount: true },
      _count: { _all: true }
    }),
    prisma.studentBalance.aggregate({
      where: { collegeId },
      _sum: { outstanding: true }
    }),
    prisma.paymentAttempt.findMany({
      where: { collegeId },
      include: {
        invoice: {
          include: { student: true }
        },
        channel: true,
        evidences: true
      },
      orderBy: { updatedAt: 'desc' },
      take: 8
    })
  ]);

  return res.json({
    collectedVerified: toAmount(verified._sum.amount),
    collectedVerifiedCount: verified._count._all,
    pendingUnderReview: toAmount(pending._sum.amount),
    pendingUnderReviewCount: pending._count._all,
    officialOutstandingArrears: toAmount(outstandingAgg._sum.outstanding),
    recentActivity: recentActivity.map((item) => {
      const row = serializeAttemptForAdmin(item);
      return {
        attemptId: row.id,
        invoiceCode: row.invoiceCode,
        studentName: row.studentName,
        studentIndex: row.studentIndex,
        amount: row.amount,
        status: row.status,
        statusLabel: row.statusLabel,
        reference: row.reference,
        updatedAt: item.updatedAt
      };
    })
  });
};

const initializePayment = async (req, res) => {
  if (req.body?.applicationNumber || req.body?.admissionToken || req.user?.userType === 'admission') {
    return initializeAdmissionPayment(req, res);
  }
  return initiatePaystackPayment(req, res);
};

module.exports = {
  initializePayment,
  initiatePaystackPayment,
  submitProof,
  listChannels,
  getCurrentInvoice,
  getInvoiceById,
  createInvoice,
  listPaymentHistory,
  confirmAttempt,
  cancelAttemptByReference,
  getAttemptByReference,
  handleWebhook,
  verifySignature,
  listPayments,
  recordPayment,
  updatePaymentStatus,
  listAdminPendingPayments,
  listAdminCollectedPayments,
  listAdminRejectedPayments,
  getAdminPaymentDetails,
  verifyAdminPaymentAttempt,
  rejectAdminPaymentAttempt,
  adminPaymentsSummary
};

