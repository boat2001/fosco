const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const ROLE_KEYWORDS = {
  accounts_office: ['accounts', 'fees', 'payment', 'invoice', 'receipt', 'arrears', 'billing', 'refund'],
  finance_office: ['finance', 'budget', 'approval', 'expense', 'revenue', 'fund'],
  registry: ['registry', 'admission', 'enrollment', 'records', 'index', 'transcript'],
  academic: ['academic', 'course', 'class', 'results', 'exam', 'lecture', 'attendance'],
  it_office: ['it', 'ict', 'system', 'network', 'portal', 'server', 'integration'],
  student_affairs: ['student affairs', 'student', 'welfare', 'discipline', 'hostel', 'hall', 'counselling'],
  lecturer: ['lecturer', 'course', 'class', 'students', 'academic'],
  principal: ['principal'],
  vice_principal: ['vice principal']
};
const PRIVILEGED_ROLES = new Set(['principal', 'vice_principal']);

const normalize = (value) => String(value || '').toLowerCase();
const normalizeRole = (value) => normalize(value).replace(/\s+/g, '_');
const splitTokens = (value) =>
  normalize(value)
    .split(/[^a-z0-9]+/g)
    .map((item) => item.trim())
    .filter((item) => item.length > 2);
const hasSignal = (text, signals) => signals.some((signal) => signal && text.includes(signal));

const toRoleList = (...sources) =>
  Array.from(
    new Set(
      sources
        .flatMap((value) => (Array.isArray(value) ? value : [value]))
        .map(normalizeRole)
        .filter(Boolean)
    )
  );

const resolveAudienceMeta = (metadata) => {
  const audience = metadata?.audience;
  if (!audience) return null;

  if (typeof audience === 'string') {
    const lower = normalize(audience);
    return {
      scope: lower.includes('student')
        ? 'students'
        : lower.includes('staff') || lower.includes('office')
          ? 'staff'
          : 'all',
      filters: {}
    };
  }

  if (typeof audience === 'object') {
    return {
      scope: audience.scope || 'all',
      filters: audience.filters || {}
    };
  }

  return null;
};

const collectRoleSignals = (roles = []) => {
  const signals = new Set();
  roles.forEach((role) => {
    const normalizedRole = normalizeRole(role);
    signals.add(normalizedRole);
    splitTokens(normalizedRole).forEach((token) => signals.add(token));
    (ROLE_KEYWORDS[normalizedRole] || []).forEach((keyword) => signals.add(normalize(keyword)));
  });
  return Array.from(signals);
};

const isNotificationRelevantToAdmin = ({ notification, roles }) => {
  const normalizedRoles = toRoleList(roles);
  if (!normalizedRoles.length) return false;
  if (normalizedRoles.some((role) => PRIVILEGED_ROLES.has(role))) return true;

  const metadata = notification?.metadata && typeof notification.metadata === 'object'
    ? notification.metadata
    : {};

  const explicitRoles = toRoleList(
    metadata?.targetRoles,
    metadata?.roles,
    metadata?.audienceRoles,
    metadata?.notifyRoles
  );
  if (explicitRoles.length > 0) {
    return explicitRoles.some((role) => normalizedRoles.includes(role));
  }

  const audience = resolveAudienceMeta(metadata);
  if (audience) {
    if (audience.scope === 'students') return false;
    if (audience.scope === 'staff') {
      const filters = audience.filters || {};
      if (Array.isArray(filters.roles) && filters.roles.length > 0) {
        const audienceRoles = toRoleList(filters.roles);
        if (!audienceRoles.some((role) => normalizedRoles.includes(role))) return false;
      }
      if (Array.isArray(filters.staffTypes) && filters.staffTypes.length > 0) {
        const isLecturer = normalizedRoles.includes('lecturer');
        if (isLecturer && !filters.staffTypes.includes('lecturer')) return false;
        if (!isLecturer && !filters.staffTypes.includes('administrator')) return false;
      }
    }
  }

  const ticketAssignedTo = normalize(metadata?.ticketAssignedTo);
  if (ticketAssignedTo && ticketAssignedTo !== 'admin desk') {
    const signals = collectRoleSignals(normalizedRoles);
    return hasSignal(ticketAssignedTo, signals);
  }

  return true;
};

const listNotifications = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const items = await prisma.notification.findMany({
    where: {
      collegeId,
      userId,
      type: { notIn: ['auth_otp', 'announcement_state'] }
    },
    orderBy: { createdAt: 'desc' }
  });

  let filteredItems = items;
  if (req.user?.userType === 'admin') {
    const adminRoles = toRoleList(req.user?.activeRole, req.user?.mainRole, req.user?.roles);
    filteredItems = items.filter((notification) =>
      isNotificationRelevantToAdmin({ notification, roles: adminRoles })
    );
  }

  await trackEvent(req, {
    module: 'notifications',
    action: 'list_viewed',
    entity: 'notification',
    status: 'success',
    metadata: { count: filteredItems.length }
  });
  return res.json(filteredItems);
};

const markRead = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const { id } = req.params;
  const existing = await prisma.notification.findFirst({
    where: {
      id,
      collegeId,
      userId,
      type: { notIn: ['auth_otp', 'announcement_state'] }
    }
  });
  if (!existing) return res.status(404).json({ message: 'Notification not found' });
  const notif = await prisma.notification.update({
    where: { id },
    data: { read: true }
  });
  await trackEvent(req, {
    module: 'notifications',
    action: 'read',
    entity: 'notification',
    entityId: notif.id,
    status: 'read'
  });
  return res.json(notif);
};

const markAllRead = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;

  const baseWhere = {
    collegeId,
    userId,
    type: { notIn: ['auth_otp', 'announcement_state'] },
    read: false
  };

  let idsToMark = null;
  if (req.user?.userType === 'admin') {
    const adminRoles = toRoleList(req.user?.activeRole, req.user?.mainRole, req.user?.roles);
    const unreadItems = await prisma.notification.findMany({
      where: baseWhere,
      orderBy: { createdAt: 'desc' }
    });
    const visibleUnreadItems = unreadItems.filter((notification) =>
      isNotificationRelevantToAdmin({ notification, roles: adminRoles })
    );
    idsToMark = visibleUnreadItems.map((item) => item.id);
  }

  const result = await prisma.notification.updateMany({
    where: idsToMark
      ? {
          ...baseWhere,
          id: { in: idsToMark }
        }
      : baseWhere,
    data: { read: true }
  });

  await trackEvent(req, {
    module: 'notifications',
    action: 'read_all',
    entity: 'notification',
    status: 'success',
    metadata: {
      count: result.count
    }
  });

  return res.json({ updated: result.count });
};

module.exports = { listNotifications, markRead, markAllRead };
