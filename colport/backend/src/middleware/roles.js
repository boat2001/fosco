const { prisma } = require('../config/db');

const DEFAULT_ROLE_MODULES = {
  principal: ['*'],
  vice_principal: [
    'announcements',
    'tickets',
    'payments',
    'students',
    'staff',
    'admissions',
    'approvals',
    'analytics',
    'committees'
  ],
  it_office: ['systems', 'it', 'staff', 'analytics', 'announcements', 'tickets'],
  accounts_office: ['payments', 'fees', 'reconciliation', 'tickets', 'announcements'],
  finance_office: ['approvals', 'payments', 'fees', 'analytics', 'announcements'],
  registry: ['students', 'staff', 'admissions', 'announcements', 'tickets'],
  lecturer: ['academics', 'announcements', 'tickets', 'chat']
};

// Offices whose own records live under /api/offices still share the college's
// announcements and reported issues with everyone else.
[
  'academic', 'hod', 'quality_assurance', 'sts', 'student_affairs', 'counsellor', 'hall_master', 'src',
  'procurement', 'stores', 'maintenance', 'estate', 'transport', 'librarian', 'secretary', 'auditor'
].forEach((role) => {
  DEFAULT_ROLE_MODULES[role] = ['announcements', 'tickets'];
});

const collectUserRoles = (user) => {
  const roles = new Set([...(user?.roles || [])]);
  if (user?.activeRole) roles.add(user.activeRole);
  if (user?.mainRole) roles.add(user.mainRole);
  return Array.from(roles).filter(Boolean);
};

const collectDefaultModules = (roles) => {
  const modules = new Set();
  roles.forEach((role) => {
    (DEFAULT_ROLE_MODULES[role] || []).forEach((moduleKey) => modules.add(moduleKey));
  });
  return modules;
};

const collectCustomModules = async ({ collegeId, roles }) => {
  if (!collegeId || !roles.length) return new Set();
  const items = await prisma.role.findMany({
    where: { collegeId, name: { in: roles } },
    select: { modules: true }
  });
  const modules = new Set();
  items.forEach((item) => {
    (item.modules || []).forEach((moduleKey) => modules.add(moduleKey));
  });
  return modules;
};

const requireRole = (allowedRoles = []) => (req, res, next) => {
  if (allowedRoles.length === 0) return next();
  const userRoles = collectUserRoles(req.user);
  const hasRole = userRoles.some((role) => allowedRoles.includes(role));
  if (!hasRole) return res.status(403).json({ message: 'Forbidden' });
  return next();
};

const requireModuleAccess = (moduleKey, options = {}) => async (req, res, next) => {
  const { allowStudent = false, allowAnonymous = false } = options;
  const user = req.user;
  if (!user) {
    if (allowAnonymous) return next();
    return res.status(401).json({ message: 'Authentication required' });
  }

  if (user.userType === 'student') {
    if (allowStudent) return next();
    return res.status(403).json({ message: 'Module access denied' });
  }

  const roles = collectUserRoles(user);
  if (!roles.length) return res.status(403).json({ message: 'Module access denied' });

  try {
    const allowedModules = collectDefaultModules(roles);
    const customModules = await collectCustomModules({ collegeId: req.collegeId, roles });
    customModules.forEach((moduleName) => allowedModules.add(moduleName));

    if (allowedModules.has('*') || allowedModules.has(moduleKey)) return next();
    return res.status(403).json({ message: 'Module access denied' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to evaluate module access' });
  }
};

module.exports = {
  requireRole,
  requireModuleAccess,
  DEFAULT_ROLE_MODULES
};
