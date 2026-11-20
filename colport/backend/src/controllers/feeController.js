const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');
const { normalizeFeeAccount } = require('../utils/feeStatus');
const { ensureCurrentInvoice, formatInvoice } = require('../services/paymentEngine');

const toLegacyFeeStatus = (paymentState) => {
  if (paymentState === 'PAID') return 'Fully Paid';
  if (paymentState === 'PARTIALLY_PAID') return 'Paying';
  return 'Not Paid';
};

const toLegacyPaymentStatus = (status) => {
  if (status === 'AUTO_VERIFIED' || status === 'MANUAL_VERIFIED') return 'completed';
  if (status === 'UNDER_REVIEW') return 'under_review';
  if (status === 'REJECTED') return 'rejected';
  if (status === 'FAILED') return 'failed';
  return 'pending';
};

const getFeesSummary = async (req, res) => {
  const collegeId = req.collegeId;
  const studentId = req.user?.id || req.query.studentId;
  if (!studentId) {
    return res.status(400).json({ message: 'studentId is required' });
  }

  const currentInvoice = await ensureCurrentInvoice({
    collegeId,
    studentId,
    createIfMissing: true
  });

  if (currentInvoice) {
    const invoice = formatInvoice(currentInvoice);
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

    const paymentHistory = attempts.map((attempt) => {
      const evidence = Array.isArray(attempt.evidences) && attempt.evidences.length > 0
        ? attempt.evidences[0]
        : null;
      return {
        id: attempt.id,
        amount: Number(attempt.amount || 0),
        method: attempt.channel?.label || 'Payment',
        channel: attempt.channel?.type || 'PAYMENT',
        channelLabel: attempt.channel?.label || 'Payment',
        status: toLegacyPaymentStatus(attempt.status),
        reference: evidence?.reference || attempt.reference || attempt.id,
        receiptId: evidence?.reference || attempt.reference || attempt.id,
        createdAt: attempt.createdAt
      };
    });

    const payload = {
      invoiceId: invoice.id,
      invoiceCode: invoice.invoiceCode,
      totalAmount: Number(invoice.totalAmount || 0),
      paidAmount: Number(invoice.amountPaidVerified || 0),
      amountPaidVerified: Number(invoice.amountPaidVerified || 0),
      amountPendingReview: Number(invoice.amountPendingReview || 0),
      pendingReview: Number(invoice.amountPendingReview || 0),
      balance: Number(invoice.outstanding || 0),
      officialOutstanding: Number(invoice.outstanding || 0),
      status: toLegacyFeeStatus(invoice.paymentState),
      invoiceStatus: invoice.status,
      paymentState: invoice.paymentState,
      paymentStateLabel: invoice.paymentStateLabel,
      breakdown: Array.isArray(invoice.feeItems) ? invoice.feeItems : [],
      paymentHistory
    };

    await trackEvent(req, {
      module: 'fees',
      action: 'summary_viewed',
      entity: 'fee_invoice',
      entityId: invoice.id,
      status: payload.status
    });

    return res.json(payload);
  }

  let account = await prisma.feeAccount.findFirst({ where: { collegeId, studentId } });
  if (!account) {
    account = {
      studentId,
      totalAmount: 0,
      paidAmount: 0,
      balance: 0,
      status: 'Not Paid',
      breakdown: [],
      paymentHistory: []
    };
  } else {
    account.breakdown = account.breakdown || [];
    account.paymentHistory = account.paymentHistory || [];
  }
  const normalizedAccount = normalizeFeeAccount(account);
  if (account?.id && normalizedAccount.status !== account.status) {
    await prisma.feeAccount.update({
      where: { id: account.id },
      data: { status: normalizedAccount.status }
    });
  }
  account = normalizedAccount;

  await trackEvent(req, {
    module: 'fees',
    action: 'summary_viewed',
    entity: 'fee_account',
    entityId: studentId,
    status: account.status || 'Not Paid'
  });

  return res.json(account);
};

const listFeeItems = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.feeItem.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'fees',
    action: 'items_viewed',
    entity: 'fee_item',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createFeeItem = async (req, res) => {
  const collegeId = req.collegeId;
  const { name, amount, category, appliesTo } = req.body;
  if (!name || amount === undefined) {
    return res.status(400).json({ message: 'name and amount are required' });
  }
  const item = await prisma.feeItem.create({
    data: {
      collegeId,
      name: name.trim(),
      amount: Number(amount),
      category: category || 'Core',
      appliesTo: appliesTo || 'All levels',
      createdBy: req.user?.id
    }
  });
  await trackEvent(req, {
    module: 'fees',
    action: 'item_created',
    entity: 'fee_item',
    entityId: item.id,
    status: item.status
  });
  return res.status(201).json(item);
};

const updateFeeItem = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['name', 'amount', 'category', 'appliesTo', 'status'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  const existing = await prisma.feeItem.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Fee item not found' });
  const item = await prisma.feeItem.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'fees',
    action: 'item_updated',
    entity: 'fee_item',
    entityId: item.id,
    status: item.status,
    metadata: payload
  });
  return res.json(item);
};

module.exports = {
  getFeesSummary,
  listFeeItems,
  createFeeItem,
  updateFeeItem
};
