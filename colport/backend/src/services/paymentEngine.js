const { prisma } = require('../config/db');
const { deriveFeeStatus } = require('../utils/feeStatus');

const VERIFIED_ATTEMPT_STATUSES = ['AUTO_VERIFIED', 'MANUAL_VERIFIED'];

const toAmount = (value) => {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount)) return 0;
  return Math.max(amount, 0);
};

const computeInvoiceState = (invoice = {}) => {
  const totalAmount = toAmount(invoice.totalAmount);
  const amountPaidVerified = toAmount(invoice.amountPaidVerified);
  const amountPendingReview = toAmount(invoice.amountPendingReview);
  const outstanding = Math.max(totalAmount - amountPaidVerified, 0);

  let paymentState = 'UNPAID';
  if (amountPaidVerified <= 0) {
    paymentState = 'UNPAID';
  } else if (outstanding <= 0 || amountPaidVerified >= totalAmount) {
    paymentState = 'PAID';
  } else {
    paymentState = 'PARTIALLY_PAID';
  }

  return {
    totalAmount,
    amountPaidVerified,
    amountPendingReview,
    outstanding,
    paymentState,
    status: amountPendingReview > 0 ? 'HAS_PENDING_REVIEW' : paymentState
  };
};

const mapPaymentStateToLabel = (paymentState) => {
  if (paymentState === 'PAID') return 'Paid';
  if (paymentState === 'PARTIALLY_PAID') return 'Partially Paid';
  return 'Unpaid';
};

const formatInvoice = (invoice = {}) => {
  const computed = computeInvoiceState(invoice);
  return {
    ...invoice,
    ...computed,
    paymentStateLabel: mapPaymentStateToLabel(computed.paymentState)
  };
};

const projectInvoiceAfterVerification = ({ invoice, amount, wasUnderReview }) =>
  computeInvoiceState({
    ...invoice,
    amountPaidVerified: toAmount(invoice.amountPaidVerified) + toAmount(amount),
    amountPendingReview: Math.max(
      toAmount(invoice.amountPendingReview) - (wasUnderReview ? toAmount(amount) : 0),
      0
    )
  });

const projectInvoiceAfterRejection = ({ invoice, amount }) =>
  computeInvoiceState({
    ...invoice,
    amountPendingReview: Math.max(toAmount(invoice.amountPendingReview) - toAmount(amount), 0)
  });

const buildInvoiceCode = ({ collegeId, serial }) => {
  const college = String(collegeId || 'COL')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4);
  const year = new Date().getFullYear();
  return `${college || 'COL'}-${year}-${String(serial).padStart(6, '0')}`;
};

const ensureDefaultPaymentChannels = async ({ collegeId, db = prisma }) => {
  const defaults = [
    {
      type: 'PAYSTACK',
      mode: 'AUTO',
      label: 'Paystack',
      accountName: 'Colport Instant Fees',
      isActive: true
    },
    {
      type: 'BANK_TELLER',
      mode: 'MANUAL',
      label: 'College Main Bank',
      bankName: 'College Bank',
      accountNumber: '0000000000',
      accountName: 'College Fees Account',
      isActive: true
    }
  ];

  const existing = await db.paymentChannel.findMany({
    where: { collegeId },
    select: { id: true, label: true }
  });
  const labelSet = new Set(existing.map((item) => item.label));

  for (const channel of defaults) {
    if (labelSet.has(channel.label)) continue;
    await db.paymentChannel.create({
      data: {
        collegeId,
        ...channel
      }
    });
  }

  return db.paymentChannel.findMany({
    where: { collegeId, isActive: true },
    orderBy: { createdAt: 'asc' }
  });
};

const ensureCurrentInvoice = async ({
  collegeId,
  studentId,
  createIfMissing = true,
  db = prisma
}) => {
  let invoice = await db.feeInvoice.findFirst({
    where: { collegeId, studentId },
    orderBy: { createdAt: 'desc' }
  });

  if (!invoice && createIfMissing) {
    const [account, count] = await Promise.all([
      db.feeAccount.findFirst({
        where: { collegeId, studentId }
      }),
      db.feeInvoice.count({ where: { collegeId } })
    ]);

    const state = computeInvoiceState({
      totalAmount: account?.totalAmount || 0,
      amountPaidVerified: account?.paidAmount || 0,
      amountPendingReview: 0
    });

    invoice = await db.feeInvoice.create({
      data: {
        collegeId,
        studentId,
        invoiceCode: buildInvoiceCode({ collegeId, serial: count + 1 }),
        periodLabel: account?.dueDate ? `Current (${account.dueDate})` : 'Current',
        feeItems: Array.isArray(account?.breakdown) ? account.breakdown : [],
        totalAmount: state.totalAmount,
        amountPaidVerified: state.amountPaidVerified,
        amountPendingReview: 0,
        status: state.status
      }
    });
  }

  if (!invoice) return null;

  const computed = computeInvoiceState(invoice);
  if (
    computed.status !== invoice.status ||
    computed.totalAmount !== invoice.totalAmount ||
    computed.amountPaidVerified !== invoice.amountPaidVerified ||
    computed.amountPendingReview !== invoice.amountPendingReview
  ) {
    invoice = await db.feeInvoice.update({
      where: { id: invoice.id },
      data: {
        totalAmount: computed.totalAmount,
        amountPaidVerified: computed.amountPaidVerified,
        amountPendingReview: computed.amountPendingReview,
        status: computed.status
      }
    });
  }

  return formatInvoice(invoice);
};

const syncStudentBalance = async ({ collegeId, studentId, db = prisma }) => {
  const aggregate = await db.feeInvoice.aggregate({
    where: { collegeId, studentId },
    _sum: {
      totalAmount: true,
      amountPaidVerified: true
    }
  });

  const totalBilled = toAmount(aggregate._sum.totalAmount);
  const totalPaidVerified = toAmount(aggregate._sum.amountPaidVerified);
  const outstanding = Math.max(totalBilled - totalPaidVerified, 0);

  return db.studentBalance.upsert({
    where: { collegeId_studentId: { collegeId, studentId } },
    update: {
      totalBilled,
      totalPaidVerified,
      outstanding
    },
    create: {
      collegeId,
      studentId,
      totalBilled,
      totalPaidVerified,
      outstanding
    }
  });
};

const upsertLegacyPayment = async ({
  tx,
  collegeId,
  studentId,
  invoiceId,
  amount,
  reference,
  status,
  channel,
  metadata = {},
  paidAt = null
}) => {
  if (!reference) return null;

  const existing = await tx.payment.findFirst({ where: { reference } });
  if (existing) {
    return tx.payment.update({
      where: { id: existing.id },
      data: {
        collegeId,
        studentId,
        invoiceId,
        amount: toAmount(amount),
        status,
        channel: channel || existing.channel,
        metadata: {
          ...(existing.metadata || {}),
          ...(metadata || {})
        },
        paidAt: paidAt || existing.paidAt
      }
    });
  }

  return tx.payment.create({
    data: {
      collegeId,
      studentId,
      invoiceId,
      amount: toAmount(amount),
      reference,
      status,
      channel,
      metadata,
      paidAt
    }
  });
};

const syncLegacyFeeAccount = async ({ collegeId, studentId, db = prisma }) => {
  const [invoiceAgg, latestInvoice, verifiedAttempts] = await Promise.all([
    db.feeInvoice.aggregate({
      where: { collegeId, studentId },
      _sum: {
        totalAmount: true,
        amountPaidVerified: true
      }
    }),
    db.feeInvoice.findFirst({
      where: { collegeId, studentId },
      orderBy: { createdAt: 'desc' }
    }),
    db.paymentAttempt.findMany({
      where: {
        collegeId,
        invoice: { studentId },
        status: { in: VERIFIED_ATTEMPT_STATUSES }
      },
      include: {
        channel: true
      },
      orderBy: { createdAt: 'desc' },
      take: 30
    })
  ]);

  const totalAmount = toAmount(invoiceAgg._sum.totalAmount);
  const paidAmount = toAmount(invoiceAgg._sum.amountPaidVerified);
  const balance = Math.max(totalAmount - paidAmount, 0);

  const status = deriveFeeStatus({
    totalAmount,
    paidAmount,
    balance
  });

  const paymentHistory = verifiedAttempts
    .map((attempt) => ({
      amount: toAmount(attempt.amount),
      method: attempt.channel?.label || 'Payment',
      channel: attempt.channel?.type || 'PAYMENT',
      status: 'completed',
      reference: attempt.reference || attempt.id,
      createdAt: attempt.reviewedAt || attempt.createdAt
    }))
    .reverse();

  const current = await db.feeAccount.findFirst({
    where: { collegeId, studentId }
  });

  if (!current) {
    return db.feeAccount.create({
      data: {
        collegeId,
        studentId,
        totalAmount,
        paidAmount,
        balance,
        status,
        dueDate: latestInvoice?.periodLabel || null,
        breakdown: Array.isArray(latestInvoice?.feeItems) ? latestInvoice.feeItems : [],
        paymentHistory
      }
    });
  }

  return db.feeAccount.update({
    where: { id: current.id },
    data: {
      totalAmount,
      paidAmount,
      balance,
      status,
      dueDate: latestInvoice?.periodLabel || current.dueDate,
      breakdown: Array.isArray(latestInvoice?.feeItems)
        ? latestInvoice.feeItems
        : current.breakdown,
      paymentHistory
    }
  });
};

const applyVerifiedPayment = async ({
  attemptId,
  verifiedStatus,
  provider,
  providerReference,
  payload = {},
  verifiedByAdminId = null,
  reviewReason = null,
  db = prisma
}) => {
  const result = await db.$transaction(async (tx) => {
    const attempt = await tx.paymentAttempt.findFirst({
      where: { id: attemptId },
      include: {
        invoice: true,
        channel: true
      }
    });
    if (!attempt) {
      const error = new Error('Payment attempt not found');
      error.status = 404;
      throw error;
    }

    if (VERIFIED_ATTEMPT_STATUSES.includes(attempt.status)) {
      return {
        attempt,
        invoice: formatInvoice(attempt.invoice),
        alreadyApplied: true
      };
    }

    if (attempt.status === 'REJECTED') {
      const error = new Error('Rejected payment attempts cannot be verified');
      error.status = 400;
      throw error;
    }

    const wasUnderReview = attempt.status === 'UNDER_REVIEW';
    const nextInvoiceState = projectInvoiceAfterVerification({
      invoice: attempt.invoice,
      amount: attempt.amount,
      wasUnderReview
    });

    const updatedInvoice = await tx.feeInvoice.update({
      where: { id: attempt.invoiceId },
      data: {
        amountPaidVerified: nextInvoiceState.amountPaidVerified,
        amountPendingReview: nextInvoiceState.amountPendingReview,
        status: nextInvoiceState.status
      }
    });

    const updatedAttempt = await tx.paymentAttempt.update({
      where: { id: attempt.id },
      data: {
        status: verifiedStatus,
        reviewedAt: new Date(),
        reviewReason: reviewReason || null
      }
    });

    if (providerReference) {
      const existingByProviderRef = await tx.paymentTransaction.findFirst({
        where: { provider, providerReference }
      });

      if (!existingByProviderRef) {
        await tx.paymentTransaction.create({
          data: {
            attemptId: attempt.id,
            provider,
            providerReference,
            payload,
            verifiedByAdminId: verifiedByAdminId || null,
            verifiedAt: new Date()
          }
        });
      } else if (existingByProviderRef.attemptId === attempt.id) {
        await tx.paymentTransaction.update({
          where: { id: existingByProviderRef.id },
          data: {
            payload,
            verifiedByAdminId: verifiedByAdminId || existingByProviderRef.verifiedByAdminId,
            verifiedAt: new Date()
          }
        });
      } else {
        return {
          attempt: updatedAttempt,
          invoice: formatInvoice(updatedInvoice),
          alreadyApplied: true
        };
      }
    } else {
      await tx.paymentTransaction.create({
        data: {
          attemptId: attempt.id,
          provider,
          payload,
          verifiedByAdminId: verifiedByAdminId || null,
          verifiedAt: new Date()
        }
      });
    }

    await upsertLegacyPayment({
      tx,
      collegeId: attempt.collegeId,
      studentId: attempt.invoice.studentId,
      invoiceId: attempt.invoiceId,
      amount: attempt.amount,
      reference: attempt.reference || `ATTEMPT_${attempt.id}`,
      status: 'success',
      channel: attempt.channel?.type || 'PAYMENT',
      metadata: {
        source: 'payment_attempt',
        attemptId: attempt.id,
        provider
      },
      paidAt: new Date()
    });

    return {
      attempt: updatedAttempt,
      invoice: formatInvoice(updatedInvoice),
      alreadyApplied: false
    };
  });

  if (result?.attempt?.invoiceId) {
    const invoice = await db.feeInvoice.findFirst({
      where: { id: result.attempt.invoiceId },
      select: { collegeId: true, studentId: true }
    });
    if (invoice) {
      await Promise.all([
        syncStudentBalance({ collegeId: invoice.collegeId, studentId: invoice.studentId, db }),
        syncLegacyFeeAccount({ collegeId: invoice.collegeId, studentId: invoice.studentId, db })
      ]);
    }
  }

  return result;
};

const rejectPaymentAttempt = async ({
  attemptId,
  reason,
  db = prisma
}) => {
  if (!reason || !String(reason).trim()) {
    const error = new Error('Rejection reason is required');
    error.status = 400;
    throw error;
  }

  const result = await db.$transaction(async (tx) => {
    const attempt = await tx.paymentAttempt.findFirst({
      where: { id: attemptId },
      include: { invoice: true, channel: true }
    });
    if (!attempt) {
      const error = new Error('Payment attempt not found');
      error.status = 404;
      throw error;
    }

    if (attempt.status !== 'UNDER_REVIEW') {
      const error = new Error('Only under-review attempts can be rejected');
      error.status = 400;
      throw error;
    }

    const nextInvoiceState = projectInvoiceAfterRejection({
      invoice: attempt.invoice,
      amount: attempt.amount
    });

    const [updatedInvoice, updatedAttempt] = await Promise.all([
      tx.feeInvoice.update({
        where: { id: attempt.invoiceId },
        data: {
          amountPendingReview: nextInvoiceState.amountPendingReview,
          status: nextInvoiceState.status
        }
      }),
      tx.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: 'REJECTED',
          reviewedAt: new Date(),
          reviewReason: String(reason).trim()
        }
      })
    ]);

    await upsertLegacyPayment({
      tx,
      collegeId: attempt.collegeId,
      studentId: attempt.invoice.studentId,
      invoiceId: attempt.invoiceId,
      amount: attempt.amount,
      reference: attempt.reference || `ATTEMPT_${attempt.id}`,
      status: 'failed',
      channel: attempt.channel?.type || 'PAYMENT',
      metadata: {
        source: 'payment_attempt',
        attemptId: attempt.id,
        rejectionReason: String(reason).trim()
      }
    });

    return {
      attempt: updatedAttempt,
      invoice: formatInvoice(updatedInvoice)
    };
  });

  const invoice = await db.feeInvoice.findFirst({
    where: { id: result.attempt.invoiceId },
    select: { collegeId: true, studentId: true }
  });
  if (invoice) {
    await Promise.all([
      syncStudentBalance({ collegeId: invoice.collegeId, studentId: invoice.studentId, db }),
      syncLegacyFeeAccount({ collegeId: invoice.collegeId, studentId: invoice.studentId, db })
    ]);
  }

  return result;
};

module.exports = {
  VERIFIED_ATTEMPT_STATUSES,
  toAmount,
  computeInvoiceState,
  projectInvoiceAfterVerification,
  projectInvoiceAfterRejection,
  mapPaymentStateToLabel,
  formatInvoice,
  ensureDefaultPaymentChannels,
  ensureCurrentInvoice,
  syncStudentBalance,
  syncLegacyFeeAccount,
  upsertLegacyPayment,
  applyVerifiedPayment,
  rejectPaymentAttempt
};
