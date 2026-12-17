const { Prisma } = require('@prisma/client');
const { resources, byKey } = require('../src/offices/definitions');
const {
  ValidationError,
  canRead,
  canWrite,
  parseInput,
  describeResource,
  createHandlers
} = require('../src/offices/officeResource');

const staff = (...roles) => ({ id: 'admin-1', userType: 'admin', roles });

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const delegateMock = () => ({
  findMany: jest.fn().mockResolvedValue([]),
  findFirst: jest.fn().mockResolvedValue(null),
  findUnique: jest.fn(),
  create: jest.fn(({ data }) => Promise.resolve({ id: 'new-1', ...data })),
  update: jest.fn(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
  updateMany: jest.fn().mockResolvedValue({ count: 1 })
});

const makePrisma = () => {
  const prisma = { admin: delegateMock() };
  for (const resource of resources) prisma[resource.model] = delegateMock();
  prisma.$transaction = jest.fn((fn) => fn(prisma));
  return prisma;
};

const setup = (key) => {
  const prisma = makePrisma();
  const resource = byKey.get(key);
  const handlers = createHandlers(resource, { prisma, trackEvent: jest.fn() });
  return { prisma, resource, handlers };
};

const request = (user, body = {}, params = {}) => ({ user, body, params, collegeId: 'foso' });

describe('office definitions match the database schema', () => {
  const models = new Map(Prisma.dmmf.datamodel.models.map((model) => [model.name, model]));

  test.each(resources.map((resource) => [resource.key, resource]))('%s has a table with every field', (key, resource) => {
    const model = models.get(resource.model[0].toUpperCase() + resource.model.slice(1));
    expect(model).toBeDefined();
    const columns = new Set(model.fields.map((field) => field.name));
    for (const field of resource.fields) expect(columns).toContain(field.key);
    for (const column of ['collegeId', 'createdById', 'createdAt']) expect(columns).toContain(column);
  });

  test('every record type has a unique key and an office that can write it', () => {
    expect(new Set(resources.map((resource) => resource.key)).size).toBe(resources.length);
    // A read-only view (a lecturer's own courses) is kept through the record type it shows.
    for (const resource of resources) expect((resource.viewOf ? byKey.get(resource.viewOf) : resource).write.length).toBeGreaterThan(0);
  });

  test('every column shown is a field or a derived value', () => {
    for (const resource of resources) {
      const known = new Set([...resource.fields.map((field) => field.key), ...Object.keys(resource.derived || {})]);
      for (const column of resource.columns) expect([resource.key, known.has(column)]).toEqual([resource.key, true]);
    }
  });
});

describe('access rules', () => {
  test('the owning office can write; leadership can only read', () => {
    const vehicles = byKey.get('vehicles');
    expect(canWrite(vehicles, staff('transport'))).toBe(true);
    expect(canRead(vehicles, staff('principal'))).toBe(true);
    expect(canWrite(vehicles, staff('principal'))).toBe(false);
    expect(canRead(vehicles, staff('librarian'))).toBe(false);
  });

  test('counselling sessions are visible to the counsellor alone', () => {
    const sessions = byKey.get('counselling-sessions');
    expect(canRead(sessions, staff('counsellor'))).toBe(true);
    for (const role of ['principal', 'vice_principal', 'student_affairs']) expect(canRead(sessions, staff(role))).toBe(false);
  });

  test('students never reach office records, whatever their token claims', () => {
    expect(canRead(byKey.get('trips'), { id: 's1', userType: 'student', roles: ['transport'] })).toBe(false);
  });

  test('a second role counts, as with the rest of Adboard', () => {
    expect(canWrite(byKey.get('stock'), { userType: 'admin', roles: ['registry'], activeRole: 'stores' })).toBe(true);
  });

  test('metadata tells Adboard whether the viewer may change records', () => {
    expect(describeResource(byKey.get('stock-movements'), staff('stores'))).toMatchObject({ canWrite: true, canUpdate: false });
    expect(describeResource(byKey.get('stock'), staff('auditor'))).toMatchObject({ canWrite: false, canUpdate: false });
  });

  test('dashboards count what matters for each register', () => {
    expect(describeResource(byKey.get('stock'), staff('stores')).attention).toEqual({ key: 'level', values: ['Reorder'], label: 'to reorder' });
    expect(describeResource(byKey.get('work-orders'), staff('maintenance')).attention).toEqual({ values: ['Open', 'Assigned', 'In progress'], label: 'open' });
    expect(describeResource(byKey.get('stock-movements'), staff('stores')).attention).toBeNull();
  });
});

describe('parseInput', () => {
  const exams = byKey.get('exams');
  const valid = {
    courseCode: 'EBS 101', courseTitle: 'Child Development', kind: 'Resit', level: '100',
    examDate: '2026-12-07', startTime: '09:00', durationMinutes: '120', venue: 'Main Hall'
  };

  test('converts types and fills the default status', () => {
    const data = parseInput(exams, valid, { partial: false });
    expect(data.durationMinutes).toBe(120);
    expect(data.examDate.toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(data.status).toBe('Scheduled');
  });

  test.each([
    [{ courseCode: '' }, 'Course code is required.'],
    [{ kind: 'Oral' }, 'Type must be one of'],
    [{ examDate: '2026-02-30' }, 'Date must be a valid date.'],
    [{ startTime: '9am' }, 'Starts must be a time'],
    [{ durationMinutes: '5' }, 'at least 15'],
    [{ durationMinutes: '1.5' }, 'whole number']
  ])('rejects %j', (override, message) => {
    expect(() => parseInput(exams, { ...valid, ...override }, { partial: false })).toThrow(message);
  });

  test('ignores fields the client may not set', () => {
    const items = byKey.get('library-items');
    const data = parseInput(items, { title: 'Pedagogy', author: 'Agyei', category: 'Education', copies: 3, available: 99, collegeId: 'other' }, { partial: false });
    expect(data).not.toHaveProperty('available');
    expect(data).not.toHaveProperty('collegeId');
  });

  test('updates change only what was sent, and cannot reopen create-only fields', () => {
    const stock = byKey.get('stock');
    expect(parseInput(stock, { quantity: 500, reorderLevel: 4 }, { partial: true })).toEqual({ reorderLevel: 4 });
    expect(() => parseInput(stock, { name: ' ' }, { partial: true })).toThrow('Item is required.');
  });

  test('money keeps exact cents', () => {
    const data = parseInput(byKey.get('estate-projects'), { title: 'Roof', location: 'Block A', budget: '1250.50' }, { partial: false });
    expect(data.budget.toString()).toBe('1250.5');
    expect(() => parseInput(byKey.get('estate-projects'), { title: 'Roof', location: 'Block A', budget: '12.345' }, { partial: false })).toThrow('amount');
  });
});

describe('handlers', () => {
  test('lists only the caller college', async () => {
    const { prisma, handlers } = setup('vehicles');
    await handlers.list(request(staff('transport')), createRes());
    expect(prisma.vehicle.findMany.mock.calls[0][0].where).toEqual({ collegeId: 'foso' });
  });

  test('refuses writes from other offices', async () => {
    const { prisma, handlers } = setup('vehicles');
    const res = createRes();
    await handlers.create(request(staff('principal'), { registration: 'GR 1-21', makeModel: 'Bus', seats: 30 }), res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prisma.vehicle.create).not.toHaveBeenCalled();
  });

  test('records the college and author on create, whatever the body says', async () => {
    const { prisma, handlers } = setup('vehicles');
    const res = createRes();
    await handlers.create(request(staff('transport'), { registration: 'GR 1-21', makeModel: 'Bus', seats: 30, collegeId: 'evil' }), res);
    expect(prisma.vehicle.create.mock.calls[0][0].data).toMatchObject({ collegeId: 'foso', createdById: 'admin-1', status: 'Available' });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('cannot update a record from another college', async () => {
    const { prisma, handlers } = setup('vehicles');
    const res = createRes();
    await handlers.update(request(staff('transport'), { status: 'In service' }, { id: 'v-other' }), res);
    expect(prisma.vehicle.findFirst.mock.calls[0][0].where).toEqual({ id: 'v-other', collegeId: 'foso' });
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('a timetable slot cannot double-book a venue', async () => {
    const { prisma, handlers } = setup('timetable');
    prisma.timetableSlot.findFirst.mockResolvedValue({ startTime: '08:00', endTime: '10:00', courseCode: 'EBS 101' });
    const res = createRes();
    await handlers.create(request(staff('academic'), {
      courseCode: 'EBS 102', courseTitle: 'Methods', lecturer: 'Mr. Owusu', level: '100', semester: 'First',
      day: 'Monday', startTime: '09:00', endTime: '11:00', venue: 'LT1'
    }), res);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json.mock.calls[0][0].message).toContain('LT1 is already booked on Monday 08:00–10:00');
    expect(prisma.timetableSlot.create).not.toHaveBeenCalled();
  });

  test('issuing more stock than the balance is refused', async () => {
    const { prisma, handlers } = setup('stock-movements');
    prisma.stockItem.findFirst.mockResolvedValue({ id: 'i1', name: 'A4 paper', unit: 'ream', quantity: 3 });
    const res = createRes();
    await handlers.create(request(staff('stores'), { stockItemId: 'i1', direction: 'Issued', quantity: 5, party: 'Registry', movedOn: '2026-10-30' }), res);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json.mock.calls[0][0].message).toBe('Only 3 ream of A4 paper in stock.');
    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
  });

  test('a receipt raises the balance inside the same transaction', async () => {
    const { prisma, handlers } = setup('stock-movements');
    prisma.stockItem.findFirst.mockResolvedValue({ id: 'i1', name: 'A4 paper', unit: 'ream', quantity: 3 });
    prisma.stockMovement.findUnique.mockResolvedValue({ id: 'new-1', stockItem: { name: 'A4 paper' } });
    const res = createRes();
    await handlers.create(request(staff('stores'), { stockItemId: 'i1', direction: 'Received', quantity: 10, party: 'Supplier', movedOn: '2026-10-30' }), res);
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(prisma.stockItem.updateMany.mock.calls[0][0]).toMatchObject({ data: { quantity: { increment: 10 } } });
    expect(res.json.mock.calls[0][0]).toMatchObject({ stockItemIdLabel: 'A4 paper' });
  });

  test('stock movements cannot be edited', async () => {
    const { handlers } = setup('stock-movements');
    const res = createRes();
    await handlers.update(request(staff('stores'), { quantity: 1 }, { id: 'm1' }), res);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('a loan is refused when every copy is out', async () => {
    const { prisma, handlers } = setup('library-loans');
    prisma.libraryItem.findFirst.mockResolvedValue({ id: 'b1', title: 'Pedagogy', status: 'Available' });
    prisma.libraryItem.updateMany.mockResolvedValue({ count: 0 });
    const res = createRes();
    await handlers.create(request(staff('librarian'), { libraryItemId: 'b1', borrowerName: 'Ama', borrowerId: 'FSCE/PRI/21/0048', issuedOn: '2026-10-30', dueOn: '2026-11-13' }), res);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(prisma.libraryLoan.create).not.toHaveBeenCalled();
  });

  test('returning a loan puts the copy back and dates the return', async () => {
    const { prisma, handlers } = setup('library-loans');
    prisma.libraryLoan.findFirst.mockResolvedValue({ id: 'l1', libraryItemId: 'b1', status: 'On loan', issuedOn: new Date('2026-10-01'), dueOn: new Date('2026-10-15') });
    prisma.libraryLoan.findUnique.mockResolvedValue({ id: 'l1', status: 'Returned', libraryItem: { title: 'Pedagogy' } });
    const res = createRes();
    await handlers.update(request(staff('librarian'), { status: 'Returned' }, { id: 'l1' }), res);
    expect(prisma.libraryItem.update).toHaveBeenCalledWith({ where: { id: 'b1' }, data: { available: { increment: 1 } } });
    expect(prisma.libraryLoan.update.mock.calls[0][0].data.returnedOn).toBeInstanceOf(Date);
  });

  test('a closed loan cannot be reopened', async () => {
    const { prisma, handlers } = setup('library-loans');
    prisma.libraryLoan.findFirst.mockResolvedValue({ id: 'l1', libraryItemId: 'b1', status: 'Returned' });
    const res = createRes();
    await handlers.update(request(staff('librarian'), { status: 'On loan' }, { id: 'l1' }), res);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(prisma.libraryItem.update).not.toHaveBeenCalled();
  });

  test('reducing copies below those on loan is refused', async () => {
    const { prisma, handlers } = setup('library-items');
    prisma.libraryItem.findFirst.mockResolvedValue({ id: 'b1', title: 'Pedagogy', copies: 5, available: 2 });
    const res = createRes();
    await handlers.update(request(staff('librarian'), { copies: 2 }, { id: 'b1' }), res);
    expect(res.status).toHaveBeenCalledWith(409);
  });

  test('heads of department are held to their own department', async () => {
    const { prisma, handlers } = setup('allocations');
    prisma.admin.findFirst.mockResolvedValue({ department: 'Science' });
    await handlers.list(request(staff('hod')), createRes());
    expect(prisma.courseAllocation.findMany.mock.calls[0][0].where).toEqual({ collegeId: 'foso', department: 'Science' });

    const res = createRes();
    await handlers.create(request(staff('hod'), {
      department: 'Mathematics', courseCode: 'SCI 111', courseTitle: 'Physics', lecturer: 'Dr. Asare',
      level: '100', semester: 'First', creditHours: 3, academicYear: '2026/2027'
    }), res);
    expect(prisma.courseAllocation.create.mock.calls[0][0].data.department).toBe('Science');
  });

  test('a head of department without a department on record is told why', async () => {
    const { prisma, handlers } = setup('allocations');
    prisma.admin.findFirst.mockResolvedValue({ department: null });
    const res = createRes();
    await handlers.list(request(staff('hod')), res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json.mock.calls[0][0].message).toContain('Ask Registry');
  });

  test('lecturers see only the courses and lectures that name them, and cannot change them', async () => {
    const { prisma, handlers } = setup('my-courses');
    prisma.admin.findFirst.mockResolvedValue({ firstName: 'Kojo', lastName: 'Antwi' });
    await handlers.list(request(staff('lecturer')), createRes());
    expect(prisma.courseAllocation.findMany.mock.calls[0][0].where).toEqual({
      collegeId: 'foso',
      AND: [
        { lecturer: { contains: 'Kojo', mode: 'insensitive' } },
        { lecturer: { contains: 'Antwi', mode: 'insensitive' } }
      ]
    });
    expect(canWrite(byKey.get('my-courses'), staff('lecturer'))).toBe(false);
    expect(canRead(byKey.get('my-lectures'), staff('lecturer'))).toBe(true);
    expect(canRead(byKey.get('timetable'), staff('lecturer'))).toBe(false);
  });

  test('unexpected errors are not swallowed', async () => {
    const { prisma, handlers } = setup('vehicles');
    prisma.vehicle.findMany.mockRejectedValue(new Error('db down'));
    await expect(handlers.list(request(staff('transport')), createRes())).rejects.toThrow('db down');
    expect(new ValidationError('x').status).toBe(400);
  });
});
