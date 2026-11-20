const crypto = require('crypto');

const mockPrisma = {
  paymentTransaction: {
    findFirst: jest.fn()
  },
  paymentAttempt: {
    findFirst: jest.fn(),
    update: jest.fn()
  },
  payment: {
    findFirst: jest.fn(),
    update: jest.fn(),
    create: jest.fn()
  },
  admin: {
    findMany: jest.fn()
  },
  notification: {
    createMany: jest.fn(),
    create: jest.fn()
  },
  admissionApplication: {
    updateMany: jest.fn()
  },
  $transaction: jest.fn(async (handler) => handler(mockPrisma))
};

jest.mock('../src/config/db', () => ({
  prisma: mockPrisma
}));

const mockApplyVerifiedPayment = jest.fn();

jest.mock('../src/services/paymentEngine', () => ({
  VERIFIED_ATTEMPT_STATUSES: ['AUTO_VERIFIED', 'MANUAL_VERIFIED'],
  toAmount: (value) => Number(value || 0),
  computeInvoiceState: jest.fn(),
  formatInvoice: (invoice) => invoice,
  ensureDefaultPaymentChannels: jest.fn(),
  ensureCurrentInvoice: jest.fn(),
  syncStudentBalance: jest.fn(),
  syncLegacyFeeAccount: jest.fn(),
  upsertLegacyPayment: jest.fn(),
  applyVerifiedPayment: (...args) => mockApplyVerifiedPayment(...args),
  rejectPaymentAttempt: jest.fn()
}));

jest.mock('../src/utils/trackEvent', () => ({
  trackEvent: jest.fn(() => Promise.resolve())
}));

jest.mock('../src/utils/realtime', () => ({
  emitRealtime: jest.fn()
}));

jest.mock('../src/utils/auditLog', () => ({
  createAuditLog: jest.fn(() => Promise.resolve())
}));

jest.mock('../src/services/paystackService', () => {
  const original = jest.requireActual('../src/services/paystackService');
  return {
    ...original,
    verifyPaystackTransaction: jest.fn(async () => null)
  };
});

const {
  handleWebhook,
  verifySignature
} = require('../src/controllers/paymentsController');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('payments webhook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.PAYSTACK_WEBHOOK_SECRET = 'test_secret';

    mockPrisma.admin.findMany.mockResolvedValue([]);
    mockPrisma.notification.createMany.mockResolvedValue({ count: 0 });
    mockPrisma.notification.create.mockResolvedValue({});
    mockPrisma.admissionApplication.updateMany.mockResolvedValue({ count: 0 });

    mockApplyVerifiedPayment.mockResolvedValue({
      alreadyApplied: false,
      attempt: { status: 'AUTO_VERIFIED' },
      invoice: { id: 'inv-1' }
    });
  });

  test('verifySignature returns false for missing signature', () => {
    const req = {
      header: jest.fn(() => undefined),
      rawBody: Buffer.from('{}')
    };
    expect(verifySignature(req)).toBe(false);
  });

  test('handleWebhook rejects invalid signature', async () => {
    const req = {
      header: jest.fn(() => 'invalid'),
      rawBody: Buffer.from(JSON.stringify({ event: 'charge.success' })),
      body: { event: 'charge.success', data: { reference: 'REF-1' } }
    };
    const res = createRes();

    await handleWebhook(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid signature' });
  });

  test('handleWebhook processes charge.success and applies verified payment', async () => {
    const payload = {
      event: 'charge.success',
      data: {
        reference: 'REF-100',
        channel: 'mobile_money',
        paid_at: new Date().toISOString(),
        metadata: { invoiceId: 'inv-1' }
      }
    };

    const rawBody = Buffer.from(JSON.stringify(payload));
    const signature = crypto
      .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    mockPrisma.paymentTransaction.findFirst.mockResolvedValue({
      paymentAttempt: {
        id: 'attempt-1',
        collegeId: 'foso',
        invoiceId: 'inv-1',
        amount: 1500,
        reference: 'REF-100',
        status: 'INITIATED',
        invoice: {
          id: 'inv-1',
          studentId: 'student-1'
        },
        channel: {
          type: 'PAYSTACK',
          label: 'Paystack'
        },
        evidences: []
      }
    });

    const req = {
      header: jest.fn((name) => (name === 'x-paystack-signature' ? signature : undefined)),
      rawBody,
      body: payload,
      app: { get: jest.fn(() => null) }
    };
    const res = createRes();

    await handleWebhook(req, res);

    expect(mockApplyVerifiedPayment).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith({ received: true });
  });

  test('handleWebhook is idempotent-friendly when payment already applied', async () => {
    const payload = {
      event: 'charge.success',
      data: { reference: 'REF-200' }
    };

    const rawBody = Buffer.from(JSON.stringify(payload));
    const signature = crypto
      .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    mockPrisma.paymentTransaction.findFirst.mockResolvedValue({
      paymentAttempt: {
        id: 'attempt-2',
        collegeId: 'foso',
        invoiceId: 'inv-2',
        amount: 700,
        reference: 'REF-200',
        status: 'AUTO_VERIFIED',
        invoice: { id: 'inv-2', studentId: 'student-2' },
        channel: { type: 'PAYSTACK', label: 'Paystack' },
        evidences: []
      }
    });

    mockApplyVerifiedPayment
      .mockResolvedValueOnce({ alreadyApplied: false, attempt: { status: 'AUTO_VERIFIED' }, invoice: { id: 'inv-2' } })
      .mockResolvedValueOnce({ alreadyApplied: true, attempt: { status: 'AUTO_VERIFIED' }, invoice: { id: 'inv-2' } });

    const req = {
      header: jest.fn((name) => (name === 'x-paystack-signature' ? signature : undefined)),
      rawBody,
      body: payload,
      app: { get: jest.fn(() => null) }
    };

    const firstRes = createRes();
    const secondRes = createRes();

    await handleWebhook(req, firstRes);
    await handleWebhook(req, secondRes);

    expect(firstRes.json).toHaveBeenCalledWith({ received: true });
    expect(secondRes.json).toHaveBeenCalledWith({ received: true });
    expect(mockApplyVerifiedPayment).toHaveBeenCalledTimes(2);
  });
});

