const mockPrisma = {
  role: {
    findMany: jest.fn()
  }
};

jest.mock('../src/config/db', () => ({
  prisma: mockPrisma
}));

const { requireRole, requireModuleAccess } = require('../src/middleware/roles');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('requireRole', () => {
  test('allows any request through when no roles are specified', () => {
    const req = { user: null };
    const res = createRes();
    const next = jest.fn();

    requireRole([])(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('allows a user whose roles array contains an allowed role', () => {
    const req = { user: { roles: ['accounts_office'] } };
    const res = createRes();
    const next = jest.fn();

    requireRole(['accounts_office', 'finance_office'])(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('allows a user via activeRole even if roles array does not include it', () => {
    const req = { user: { roles: [], activeRole: 'principal' } };
    const res = createRes();
    const next = jest.fn();

    requireRole(['principal'])(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('denies a user with no matching role', () => {
    const req = { user: { roles: ['registry'] } };
    const res = createRes();
    const next = jest.fn();

    requireRole(['accounts_office', 'finance_office'])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: 'Forbidden' });
    expect(next).not.toHaveBeenCalled();
  });
});

describe('requireModuleAccess', () => {
  beforeEach(() => {
    mockPrisma.role.findMany.mockReset().mockResolvedValue([]);
  });

  test('401 when there is no authenticated user and anonymous access is not allowed', async () => {
    const req = { user: null };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('payments')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('allows anonymous access when explicitly permitted', async () => {
    const req = { user: null };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('payments', { allowAnonymous: true })(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('403 for a student when the module does not allow students', async () => {
    const req = { user: { userType: 'student' }, collegeId: 'foso' };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('reconciliation')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('allows a student when the module explicitly allows students', async () => {
    const req = { user: { userType: 'student' }, collegeId: 'foso' };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('payments', { allowStudent: true })(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('403 for an admin with no roles at all', async () => {
    const req = { user: { userType: 'admin', roles: [] }, collegeId: 'foso' };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('payments')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('allows an admin whose default role modules include the requested module', async () => {
    const req = {
      user: { userType: 'admin', roles: ['accounts_office'] },
      collegeId: 'foso'
    };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('payments')(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('denies an admin whose default role modules do not include the requested module', async () => {
    const req = {
      user: { userType: 'admin', roles: ['registry'] },
      collegeId: 'foso'
    };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('reconciliation')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('principal role grants access to every module via the wildcard', async () => {
    const req = {
      user: { userType: 'admin', roles: ['principal'] },
      collegeId: 'foso'
    };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('it')(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test('grants access via a custom Role.modules entry not present in the default map', async () => {
    mockPrisma.role.findMany.mockResolvedValue([{ modules: ['custom_module'] }]);
    const req = {
      user: { userType: 'admin', roles: ['registry'] },
      collegeId: 'foso'
    };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('custom_module')(req, res, next);

    expect(mockPrisma.role.findMany).toHaveBeenCalledWith({
      where: { collegeId: 'foso', name: { in: ['registry'] } },
      select: { modules: true }
    });
    expect(next).toHaveBeenCalled();
  });

  test('500 when the custom module lookup fails', async () => {
    mockPrisma.role.findMany.mockRejectedValue(new Error('db down'));
    const req = {
      user: { userType: 'admin', roles: ['registry'] },
      collegeId: 'foso'
    };
    const res = createRes();
    const next = jest.fn();

    await requireModuleAccess('registry')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(next).not.toHaveBeenCalled();
  });
});
