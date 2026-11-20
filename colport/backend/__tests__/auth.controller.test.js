var mockAdminModel = {
  update: jest.fn(),
  findUnique: jest.fn()
};

var mockPrisma = {
  college: { findUnique: jest.fn() },
  admin: { findMany: jest.fn() },
  student: { findMany: jest.fn() },
  admissionApplication: { findMany: jest.fn() },
  notification: { create: jest.fn(), findFirst: jest.fn(), update: jest.fn() }
};

jest.mock('../src/config/db', () => ({
  prisma: mockPrisma
}));

jest.mock('../src/utils/userModel', () => ({
  getUserModel: jest.fn(() => mockAdminModel)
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

const bcrypt = require('bcryptjs');
const { verifyRefreshToken } = require('../src/utils/tokens');
const { loginAdmin, loginStudent, refresh, requestAdminOtp } = require('../src/controllers/authController');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('authController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.college.findUnique.mockResolvedValue({ code: 'foso' });
    mockPrisma.admin.findMany.mockResolvedValue([
      {
        id: 'admin-1',
        collegeId: 'foso',
        userType: 'admin',
        email: 'admin@foso.edu',
        passwordHash: 'hash',
        roles: ['it_office'],
        activeRole: 'it_office',
        settings: {}
      }
    ]);
    mockAdminModel.update.mockResolvedValue({});
    mockAdminModel.findUnique.mockResolvedValue({
      id: 'admin-1',
      collegeId: 'foso',
      userType: 'admin',
      roles: ['it_office'],
      activeRole: 'it_office',
      settings: { sessions: [] }
    });
    mockPrisma.notification.create.mockResolvedValue({
      id: 'otp-1',
      metadata: {}
    });
    mockPrisma.notification.update.mockResolvedValue({});
  });

  test('loginAdmin returns session on valid credentials', async () => {
    bcrypt.compare.mockResolvedValue(true);
    const req = {
      body: { identifier: 'admin@foso.edu', password: 'pass', collegeId: 'foso' },
      query: {},
      user: null,
      ip: '127.0.0.1',
      header: jest.fn((name) => (name === 'User-Agent' ? 'jest' : undefined))
    };
    const res = createRes();

    await loginAdmin(req, res);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalled();
    expect(res.json.mock.calls[0][0]).toHaveProperty('accessToken', 'access-token');
    expect(res.json.mock.calls[0][0]).toHaveProperty('refreshToken', 'refresh-token');
  });

  test('loginAdmin rejects invalid password', async () => {
    bcrypt.compare.mockResolvedValue(false);
    const req = {
      body: { identifier: 'admin@foso.edu', password: 'wrong', collegeId: 'foso' },
      query: {},
      user: null,
      ip: '127.0.0.1',
      header: jest.fn()
    };
    const res = createRes();

    await loginAdmin(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid credentials' });
  });

  test('refresh rejects revoked refresh tokens', async () => {
    verifyRefreshToken.mockReturnValue({
      id: 'admin-1',
      collegeId: 'foso',
      userType: 'admin',
      roles: ['it_office'],
      activeRole: 'it_office'
    });
    mockAdminModel.findUnique.mockResolvedValue({
      id: 'admin-1',
      collegeId: 'foso',
      userType: 'admin',
      settings: { sessions: [{ tokenHash: 'different-hash' }] }
    });

    const req = {
      body: { refreshToken: 'revoked-token' },
      ip: '127.0.0.1',
      header: jest.fn()
    };
    const res = createRes();

    await refresh(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Refresh token revoked' });
  });

  test('requestAdminOtp is blocked until password failures unlock recovery', async () => {
    const req = {
      body: { identifier: 'admin@foso.edu', channel: 'sms', collegeId: 'foso' },
      query: {},
      header: jest.fn()
    };
    const res = createRes();

    await requestAdminOtp(req, res);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        requiresPassword: true,
        otpRecoveryAllowed: false
      })
    );
  });

  test('requestAdminOtp allows forgot-password OTP requests', async () => {
    const req = {
      body: {
        identifier: 'admin@foso.edu',
        channel: 'sms',
        collegeId: 'foso',
        purpose: 'password_reset'
      },
      query: {},
      header: jest.fn()
    };
    const res = createRes();

    await requestAdminOtp(req, res);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        challengeId: 'otp-1',
        purpose: 'password_reset'
      })
    );
  });

  test('loginStudent rejects malformed index/application identifier format', async () => {
    const req = {
      body: { identifier: 'FSCEPRI210048', password: 'pass' },
      query: {},
      header: jest.fn(),
      user: null,
      ip: '127.0.0.1'
    };
    const res = createRes();

    await loginStudent(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('Invalid index number format')
      })
    );
  });
});
