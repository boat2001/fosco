process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret';

const mockPrisma = {
  student: {
    groupBy: jest.fn()
  }
};

jest.mock('../src/config/db', () => ({
  prisma: mockPrisma
}));

jest.mock('../src/utils/trackEvent', () => ({
  trackEvent: jest.fn()
}));

const jwt = require('jsonwebtoken');
const {
  assertPublicAdmissionAccess,
  selectHallByFifo,
  inferDepartmentFromProgramme
} = require('../src/controllers/admissionsController');

const signToken = (payload, secretOverride) =>
  jwt.sign(
    { purpose: 'admissions_access', ...payload },
    secretOverride || process.env.JWT_ACCESS_SECRET,
    { expiresIn: '7d' }
  );

describe('assertPublicAdmissionAccess (impersonation guard for public admission endpoints)', () => {
  test('allows an already-authenticated admin/staff request through unconditionally', () => {
    const result = assertPublicAdmissionAccess({
      req: { user: { id: 'admin-1' } },
      existing: { email: 'someone@else.com' },
      email: 'attacker@else.com',
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toBeNull();
  });

  test('rejects an anonymous request with no token and no email', () => {
    const result = assertPublicAdmissionAccess({
      req: { user: null, header: () => undefined },
      existing: null,
      email: undefined,
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toEqual({
      status: 400,
      message: 'email or admissionToken is required for public admissions access'
    });
  });

  test('rejects an anonymous request whose email does not match the existing application', () => {
    const result = assertPublicAdmissionAccess({
      req: { user: null, header: () => undefined },
      existing: { email: 'real.applicant@example.com' },
      email: 'attacker@example.com',
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toEqual({ status: 403, message: 'Email does not match application record' });
  });

  test('allows an anonymous request whose email matches the existing application (case-insensitive)', () => {
    const result = assertPublicAdmissionAccess({
      req: { user: null, header: () => undefined },
      existing: { email: 'Real.Applicant@Example.com' },
      email: 'real.applicant@example.com',
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toBeNull();
  });

  test('allows a valid admission token scoped to the right college and application', () => {
    const token = signToken({ collegeId: 'foso', applicationNumber: 'APP-1' });
    const req = { user: null, body: { admissionToken: token }, query: {}, header: () => undefined };
    const result = assertPublicAdmissionAccess({
      req,
      existing: null,
      email: undefined,
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toBeNull();
  });

  test('rejects a valid token minted for a different college (cross-college impersonation)', () => {
    const token = signToken({ collegeId: 'komenda', applicationNumber: 'APP-1' });
    const req = { user: null, body: { admissionToken: token }, query: {}, header: () => undefined };
    const result = assertPublicAdmissionAccess({
      req,
      existing: null,
      email: undefined,
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toEqual({ status: 403, message: 'Admission token college mismatch' });
  });

  test('rejects a valid token minted for a different application number', () => {
    const token = signToken({ collegeId: 'foso', applicationNumber: 'APP-1' });
    const req = { user: null, body: { admissionToken: token }, query: {}, header: () => undefined };
    const result = assertPublicAdmissionAccess({
      req,
      existing: null,
      email: undefined,
      applicationNumber: 'APP-2',
      collegeId: 'foso'
    });
    expect(result).toEqual({ status: 403, message: 'Admission token application mismatch' });
  });

  test('rejects a garbage/expired token', () => {
    const req = {
      user: null,
      body: { admissionToken: 'not-a-real-token' },
      query: {},
      header: () => undefined
    };
    const result = assertPublicAdmissionAccess({
      req,
      existing: null,
      email: undefined,
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toEqual({ status: 401, message: 'Invalid admission token' });
  });

  test('rejects a token signed with the wrong secret', () => {
    const token = signToken({ collegeId: 'foso', applicationNumber: 'APP-1' }, 'wrong-secret');
    const req = { user: null, body: { admissionToken: token }, query: {}, header: () => undefined };
    const result = assertPublicAdmissionAccess({
      req,
      existing: null,
      email: undefined,
      applicationNumber: 'APP-1',
      collegeId: 'foso'
    });
    expect(result).toEqual({ status: 401, message: 'Invalid admission token' });
  });
});

describe('selectHallByFifo (FIFO hall assignment)', () => {
  beforeEach(() => {
    mockPrisma.student.groupBy.mockReset();
  });

  test('assigns the least-populated male hall from the default list', async () => {
    mockPrisma.student.groupBy.mockResolvedValue([
      { hall: 'Aboabo', _count: { hall: 12 } },
      { hall: 'Obiri', _count: { hall: 5 } }
    ]);

    const hall = await selectHallByFifo({ collegeId: 'foso', gender: 'Male', collegeSettings: {} });

    expect(hall).toBe('Obiri');
    expect(mockPrisma.student.groupBy).toHaveBeenCalledWith({
      by: ['hall'],
      where: { collegeId: 'foso', hall: { in: ['Aboabo', 'Obiri'] } },
      _count: { hall: true }
    });
  });

  test('assigns the least-populated female hall from the default list', async () => {
    mockPrisma.student.groupBy.mockResolvedValue([
      { hall: 'Essah', _count: { hall: 3 } },
      { hall: 'Quayson', _count: { hall: 9 } }
    ]);

    const hall = await selectHallByFifo({ collegeId: 'foso', gender: 'Female', collegeSettings: {} });

    expect(hall).toBe('Essah');
  });

  test('treats a hall with zero admitted students as the lowest count', async () => {
    mockPrisma.student.groupBy.mockResolvedValue([{ hall: 'Aboabo', _count: { hall: 20 } }]);

    const hall = await selectHallByFifo({ collegeId: 'foso', gender: 'Male', collegeSettings: {} });

    expect(hall).toBe('Obiri');
  });

  test('honors a college-specific hall list from settings instead of the FOSO defaults', async () => {
    mockPrisma.student.groupBy.mockResolvedValue([
      { hall: 'North Hall', _count: { hall: 2 } },
      { hall: 'South Hall', _count: { hall: 1 } }
    ]);

    const hall = await selectHallByFifo({
      collegeId: 'komenda',
      gender: 'Male',
      collegeSettings: { maleHalls: ['North Hall', 'South Hall'] }
    });

    expect(hall).toBe('South Hall');
    expect(mockPrisma.student.groupBy).toHaveBeenCalledWith({
      by: ['hall'],
      where: { collegeId: 'komenda', hall: { in: ['North Hall', 'South Hall'] } },
      _count: { hall: true }
    });
  });
});

describe('inferDepartmentFromProgramme', () => {
  test('maps a maths programme to Maths & ICT', () => {
    expect(
      inferDepartmentFromProgramme({ programme: 'B.ED Mathematics', collegeSettings: {} })
    ).toBe('Maths & ICT');
  });

  test('maps an ICT programme to Maths & ICT', () => {
    expect(
      inferDepartmentFromProgramme({ programme: 'B.ED ICT Education', collegeSettings: {} })
    ).toBe('Maths & ICT');
  });

  test('maps a computer science programme to Maths & ICT', () => {
    expect(
      inferDepartmentFromProgramme({ programme: 'B.ED Computer Science', collegeSettings: {} })
    ).toBe('Maths & ICT');
  });

  test('defaults to Education when the programme is unrecognized', () => {
    expect(
      inferDepartmentFromProgramme({ programme: 'General Studies', collegeSettings: {} })
    ).toBe('Education');
  });

  test('defaults to Education when no programme is given', () => {
    expect(inferDepartmentFromProgramme({ programme: '', collegeSettings: {} })).toBe('Education');
  });

  test('prefers a college-configured programme-to-department map over the built-in keyword rules', () => {
    const result = inferDepartmentFromProgramme({
      programme: 'B.ED Mathematics',
      collegeSettings: { programmeDepartmentMap: { mathematics: 'STEM Department' } }
    });
    expect(result).toBe('STEM Department');
  });
});
