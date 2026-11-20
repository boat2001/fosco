var mockUserModel = {
  update: jest.fn(),
  findUnique: jest.fn()
};

var mockPrisma = {
  college: { findUnique: jest.fn() },
  admin: { findMany: jest.fn() },
  student: { findMany: jest.fn() },
  admissionApplication: { findMany: jest.fn() },
  notification: {
    create: jest.fn(),
    findUnique: jest.fn(),
    updateMany: jest.fn()
  }
};

jest.mock('../src/config/db', () => ({
  prisma: mockPrisma
}));

jest.mock('../src/utils/userModel', () => ({
  getUserModel: jest.fn(() => mockUserModel)
}));

jest.mock('../src/utils/trackEvent', () => ({
  trackEvent: jest.fn(() => Promise.resolve())
}));

jest.mock('../src/services/otpDeliveryService', () => ({
  sendOtpCode: jest.fn(() => Promise.resolve({ mode: 'test' }))
}));

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
  hash: jest.fn(() => Promise.resolve('hashed-password'))
}));

jest.mock('../src/utils/tokens', () => ({
  signAccessToken: jest.fn(() => 'access-token'),
  signRefreshToken: jest.fn(() => 'refresh-token'),
  verifyRefreshToken: jest.fn(),
  signPasswordSetupToken: jest.fn(() => 'setup-token'),
  verifyPasswordSetupToken: jest.fn()
}));

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { portalLogin, exchangeHandoff } = require('../src/controllers/authController');

const ADMIN = {
  id: 'admin-1',
  collegeId: 'foso',
  userType: 'admin',
  email: 'lecturer@foso.edu',
  passwordHash: 'hash',
  roles: ['lecturer'],
  activeRole: 'lecturer',
  settings: {}
};

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const createReq = (body) => ({
  body,
  query: {},
  user: null,
  ip: '127.0.0.1',
  header: jest.fn((name) => (name === 'User-Agent' ? 'jest' : undefined))
});

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/** A stored handoff record for `secret`, as createHandoff would have written it. */
const handoffRecord = (secret, overrides = {}) => ({
  id: 'handoff-1',
  type: 'auth_handoff',
  read: false,
  metadata: {
    targetUserId: 'admin-1',
    userType: 'admin',
    app: 'adboard',
    secretHash: sha256(secret),
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    ...overrides
  }
});

describe('website sign-in handoff', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.college.findUnique.mockResolvedValue({ code: 'foso' });
    mockPrisma.admin.findMany.mockResolvedValue([ADMIN]);
    mockPrisma.notification.create.mockResolvedValue({ id: 'handoff-1' });
    mockPrisma.notification.updateMany.mockResolvedValue({ count: 1 });
    mockUserModel.update.mockResolvedValue({});
    mockUserModel.findUnique.mockResolvedValue({ ...ADMIN, settings: { sessions: [] } });
  });

  test('portalLogin returns a one-time code for staff, never tokens', async () => {
    bcrypt.compare.mockResolvedValue(true);
    const res = createRes();

    await portalLogin(createReq({ audience: 'staff', identifier: 'lecturer@foso.edu', password: 'pass', collegeId: 'foso' }), res);

    expect(res.status).not.toHaveBeenCalled();
    const body = res.json.mock.calls[0][0];
    expect(body.app).toBe('adboard');
    expect(body.handoffCode).toMatch(/^handoff-1\.[A-Za-z0-9_-]{43}$/);
    expect(body).not.toHaveProperty('accessToken');
    expect(body).not.toHaveProperty('refreshToken');

    // Only a hash of the secret is stored.
    const stored = mockPrisma.notification.create.mock.calls[0][0].data;
    const secret = body.handoffCode.split('.')[1];
    expect(stored.type).toBe('auth_handoff');
    expect(stored.metadata.secretHash).toBe(sha256(secret));
    expect(JSON.stringify(stored)).not.toContain(secret);
  });

  test('portalLogin rejects an unknown audience', async () => {
    const res = createRes();
    await portalLogin(createReq({ audience: 'principal', identifier: 'x', password: 'y' }), res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('portalLogin hands off to Lekcha when the website asks for it', async () => {
    bcrypt.compare.mockResolvedValue(true);
    const res = createRes();

    await portalLogin(createReq({ audience: 'staff', app: 'lekcha', identifier: 'lecturer@foso.edu', password: 'pass', collegeId: 'foso' }), res);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.json.mock.calls[0][0].app).toBe('lekcha');
    expect(mockPrisma.notification.create.mock.calls[0][0].data.metadata.app).toBe('lekcha');
  });

  test('portalLogin rejects an app that is not shared between audiences', async () => {
    const res = createRes();
    await portalLogin(createReq({ audience: 'student', app: 'adboard', identifier: 'x', password: 'y' }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockPrisma.notification.create).not.toHaveBeenCalled();
  });

  test('portalLogin passes wrong passwords through as invalid credentials', async () => {
    bcrypt.compare.mockResolvedValue(false);
    const res = createRes();
    await portalLogin(createReq({ audience: 'staff', identifier: 'lecturer@foso.edu', password: 'nope', collegeId: 'foso' }), res);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(mockPrisma.notification.create).not.toHaveBeenCalled();
  });

  test('exchangeHandoff swaps a valid code for a session', async () => {
    mockPrisma.notification.findUnique.mockResolvedValue(handoffRecord('s3cret'));
    const res = createRes();

    await exchangeHandoff(createReq({ code: 'handoff-1.s3cret', app: 'adboard' }), res);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.json.mock.calls[0][0]).toHaveProperty('accessToken', 'access-token');
    expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
      where: { id: 'handoff-1', type: 'auth_handoff', read: false },
      data: { read: true }
    });
  });

  test('exchangeHandoff refuses a code already used', async () => {
    mockPrisma.notification.findUnique.mockResolvedValue(handoffRecord('s3cret'));
    mockPrisma.notification.updateMany.mockResolvedValue({ count: 0 });
    const res = createRes();

    await exchangeHandoff(createReq({ code: 'handoff-1.s3cret', app: 'adboard' }), res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  test.each([
    ['a wrong secret', 'handoff-1.guess', 'adboard', {}],
    ['the other app', 'handoff-1.s3cret', 'howfar', {}],
    ['an app it was not issued for', 'handoff-1.s3cret', 'lekcha', {}],
    ['an expired code', 'handoff-1.s3cret', 'adboard', { expiresAt: new Date(Date.now() - 1000).toISOString() }]
  ])('exchangeHandoff refuses %s', async (_label, code, app, overrides) => {
    mockPrisma.notification.findUnique.mockResolvedValue(handoffRecord('s3cret', overrides));
    const res = createRes();

    await exchangeHandoff(createReq({ code, app }), res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(mockPrisma.notification.updateMany).not.toHaveBeenCalled();
  });
});
