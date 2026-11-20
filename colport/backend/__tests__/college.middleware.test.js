const mockPrisma = {
  college: {
    findUnique: jest.fn()
  }
};

jest.mock('../src/config/db', () => ({
  prisma: mockPrisma
}));

const { collegeMiddleware } = require('../src/middleware/college');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('collegeMiddleware', () => {
  beforeEach(() => {
    mockPrisma.college.findUnique.mockReset();
  });

  test('uses user collegeId when present, without hitting the database', async () => {
    const req = {
      user: { collegeId: 'foso' },
      header: jest.fn(),
      query: {}
    };
    const res = createRes();
    const next = jest.fn();

    await collegeMiddleware(req, res, next);

    expect(req.collegeId).toBe('foso');
    expect(next).toHaveBeenCalled();
    expect(mockPrisma.college.findUnique).not.toHaveBeenCalled();
  });

  test('falls back to header collegeId when it resolves to a real, active college', async () => {
    mockPrisma.college.findUnique.mockResolvedValue({ code: 'foso', status: 'active' });
    const req = {
      user: null,
      header: jest.fn((key) => (key.toLowerCase() === 'x-college-id' ? 'foso' : undefined)),
      query: {}
    };
    const res = createRes();
    const next = jest.fn();

    await collegeMiddleware(req, res, next);

    expect(mockPrisma.college.findUnique).toHaveBeenCalledWith({
      where: { code: 'foso' },
      select: { code: true, status: true }
    });
    expect(req.collegeId).toBe('foso');
    expect(next).toHaveBeenCalled();
  });

  test('rejects a header/query collegeId that does not match a real college', async () => {
    mockPrisma.college.findUnique.mockResolvedValue(null);
    const req = {
      user: null,
      header: jest.fn((key) => (key.toLowerCase() === 'x-college-id' ? 'not-a-real-college' : undefined)),
      query: {}
    };
    const res = createRes();
    const next = jest.fn();

    await collegeMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Unknown or inactive college' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects a collegeId that resolves to an inactive college', async () => {
    mockPrisma.college.findUnique.mockResolvedValue({ code: 'foso', status: 'suspended' });
    const req = {
      user: null,
      header: jest.fn(),
      query: { collegeId: 'foso' }
    };
    const res = createRes();
    const next = jest.fn();

    await collegeMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Unknown or inactive college' });
    expect(next).not.toHaveBeenCalled();
  });

  test('returns 400 when no collegeId is provided', async () => {
    const req = {
      user: null,
      header: jest.fn(),
      query: {}
    };
    const res = createRes();
    const next = jest.fn();

    await collegeMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'collegeId is required' });
    expect(next).not.toHaveBeenCalled();
  });
});
