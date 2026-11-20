const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const normalizeStaffType = (value) => {
  if (!value) return null;
  const normalized = String(value).trim().toLowerCase();
  if (['administrator', 'lecturer', 'dual'].includes(normalized)) return normalized;
  if (normalized === 'admin') return 'administrator';
  if (['both', 'administrator_lecturer', 'admin_lecturer'].includes(normalized)) return 'dual';
  return null;
};

const listStaff = async (req, res) => {
  const collegeId = req.collegeId;
  const admins = await prisma.admin.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  const payload = admins.map((admin) => ({
    id: admin.id,
    name: `${admin.firstName || ''} ${admin.lastName || ''}`.trim(),
    email: admin.email,
    department: admin.department || admin.title || '',
    role: admin.activeRole || admin.mainRole || '',
    roles: admin.roles || [],
    mainRole: admin.mainRole,
    activeRole: admin.activeRole,
    staffType: admin.staffType || (admin.isLecturer ? 'lecturer' : 'administrator'),
    isLecturer: Boolean(admin.isLecturer),
    status: admin.status || 'Active'
  }));
  await trackEvent(req, {
    module: 'staff',
    action: 'list_viewed',
    entity: 'admin',
    status: 'success',
    metadata: { count: payload.length }
  });
  return res.json(payload);
};

const updateStaff = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['department', 'title', 'status', 'activeRole', 'mainRole', 'staffType', 'isLecturer', 'roles'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });

  if (payload.roles !== undefined) {
    if (!Array.isArray(payload.roles) || payload.roles.length === 0) {
      return res.status(400).json({ message: 'roles must be a non-empty array' });
    }
    const uniqueRoles = Array.from(new Set(payload.roles));
    if (uniqueRoles.length > 2) {
      return res.status(400).json({ message: 'A staff member can have at most two roles' });
    }
    payload.roles = uniqueRoles;
  }

  if (payload.staffType !== undefined || payload.isLecturer !== undefined) {
    const staffType = normalizeStaffType(payload.staffType);
    if (payload.staffType !== undefined && !staffType) {
      return res.status(400).json({ message: 'Invalid staffType value' });
    }
    const nextStaffType =
      staffType ||
      (payload.isLecturer === true ? 'lecturer' : payload.isLecturer === false ? 'administrator' : null);
    if (nextStaffType) {
      payload.staffType = nextStaffType;
      payload.isLecturer = nextStaffType === 'lecturer' || nextStaffType === 'dual';
    }
  }

  const existing = await prisma.admin.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Staff not found' });
  const admin = await prisma.admin.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'staff',
    action: 'staff_updated',
    entity: 'admin',
    entityId: admin.id,
    status: admin.status,
    metadata: payload
  });
  return res.json(admin);
};

module.exports = { listStaff, updateStaff };
