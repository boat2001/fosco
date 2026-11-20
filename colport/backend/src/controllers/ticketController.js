const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');
const { emitRealtime } = require('../utils/realtime');
const { createAuditLog } = require('../utils/auditLog');

const PRIVILEGED_ADMIN_ROLES = new Set(['principal', 'vice_principal']);
const DEFAULT_TICKET_INBOX_ROLES = new Set([
  'accounts_office',
  'registry',
  'it_office'
]);
const ROLE_KEYWORDS = {
  accounts_office: ['accounts', 'fees', 'payment', 'invoice', 'receipt', 'arrears', 'billing', 'refund'],
  finance_office: ['finance', 'budget', 'approval', 'expense', 'revenue', 'fund'],
  registry: ['registry', 'admission', 'enrollment', 'records', 'index', 'transcript'],
  academic: ['academic', 'course', 'class', 'results', 'exam', 'lecture', 'attendance'],
  it_office: ['it', 'ict', 'system', 'network', 'portal', 'server', 'integration'],
  student_affairs: ['student affairs', 'student', 'welfare', 'discipline', 'hostel', 'hall', 'counselling'],
  librarian: ['library', 'librarian', 'book', 'resource', 'catalog'],
  lecturer: ['lecturer', 'course', 'class', 'students', 'academic'],
  principal: ['principal'],
  vice_principal: ['vice principal']
};
const ROLE_DESK_LABELS = {
  accounts_office: 'Accounts Office',
  finance_office: 'Finance Office',
  registry: 'Registry',
  academic: 'Academic Office',
  lecturer: 'Academic Office',
  it_office: 'IT Office',
  student_affairs: 'Student Affairs',
  principal: 'Principal Office',
  vice_principal: 'Vice Principal Office'
};

const normalize = (value) => String(value || '').toLowerCase();
const normalizeRole = (value) => normalize(value).replace(/\s+/g, '_');
const splitTokens = (value) =>
  normalize(value)
    .split(/[^a-z0-9]+/g)
    .map((item) => item.trim())
    .filter((item) => item.length > 2);
const buildTextBlob = (...parts) =>
  parts
    .flat()
    .filter((part) => part !== undefined && part !== null)
    .map((part) => (typeof part === 'object' ? JSON.stringify(part) : String(part)))
    .join(' ')
    .toLowerCase();
const hasSignal = (text, signals) => signals.some((signal) => signal && text.includes(signal));

const collectAdminRoles = (admin) =>
  Array.from(
    new Set([...(Array.isArray(admin?.roles) ? admin.roles : []), admin?.activeRole, admin?.mainRole]
      .map(normalizeRole)
      .filter(Boolean))
  );

const collectRoleSignals = (role) => {
  const normalizedRole = normalizeRole(role);
  return [
    normalizedRole,
    ...splitTokens(normalizedRole),
    ...(ROLE_KEYWORDS[normalizedRole] || [])
  ]
    .map((item) => normalize(item))
    .filter(Boolean);
};

const collectAdminSignals = (roles, department) => {
  const signals = new Set();
  roles.forEach((role) => {
    collectRoleSignals(role).forEach((signal) => signals.add(signal));
  });
  splitTokens(department).forEach((token) => signals.add(token));
  return Array.from(signals);
};

const detectHintedRoles = (text) => {
  const source = normalize(text);
  return Object.keys(ROLE_KEYWORDS).filter((role) => hasSignal(source, collectRoleSignals(role)));
};

const isAdminDesk = (assignedTo) => {
  const normalized = normalize(assignedTo);
  return !normalized || normalized === 'admin desk';
};

const shouldAdminReceiveTicket = ({ ticket, admin }) => {
  const adminRoles = collectAdminRoles(admin);
  if (!adminRoles.length) return false;
  if (adminRoles.some((role) => PRIVILEGED_ADMIN_ROLES.has(role))) return true;

  const signals = collectAdminSignals(adminRoles, admin?.department);
  const assignedTo = normalize(ticket?.assignedTo);

  if (assignedTo && !isAdminDesk(assignedTo)) {
    return hasSignal(assignedTo, signals);
  }

  const ticketText = buildTextBlob(
    ticket?.subject,
    ticket?.message,
    ticket?.category,
    ticket?.priority,
    ticket?.assignedTo
  );
  const hintedRoles = detectHintedRoles(ticketText);
  if (hintedRoles.length > 0) {
    return hintedRoles.some((role) => adminRoles.includes(role));
  }

  return adminRoles.some((role) => DEFAULT_TICKET_INBOX_ROLES.has(role));
};

const suggestAssignedDesk = ({ subject, category, message, priority }) => {
  const ticketText = buildTextBlob(subject, category, message, priority);
  const hintedRoles = detectHintedRoles(ticketText);
  const preferredRole = hintedRoles.find((role) => ROLE_DESK_LABELS[role]);
  if (!preferredRole) return 'Admin Desk';
  return ROLE_DESK_LABELS[preferredRole] || 'Admin Desk';
};

const notifyTicketDesk = async ({ collegeId, message, payload = {}, ticket = null }) => {
  const admins = await prisma.admin.findMany({
    where: { collegeId, status: 'active' },
    select: { id: true, activeRole: true, mainRole: true, roles: true, department: true }
  });

  const routedAdmins = admins
    .filter((admin) => shouldAdminReceiveTicket({ ticket: ticket || payload, admin }))
    .map((admin) => ({
      id: admin.id,
      targetRoles: collectAdminRoles(admin)
    }));

  if (!routedAdmins.length) return [];

  await prisma.notification.createMany({
    data: routedAdmins.map((admin) => ({
      collegeId,
      userId: admin.id,
      title: 'Ticket update',
      message,
      type: 'tickets',
      metadata: {
        ...payload,
        targetRoles: admin.targetRoles,
        ticketAssignedTo: ticket?.assignedTo || payload?.assignedTo || 'Admin Desk'
      }
    }))
  });

  return routedAdmins.map((admin) => admin.id);
};

const normalizeStatus = (value) => {
  if (!value) return 'open';
  const normalized = String(value).toLowerCase().replace(/\s+/g, '_');
  if (normalized === 'received') return 'open';
  if (normalized === 'review') return 'in_progress';
  if (normalized === 'inprogress') return 'in_progress';
  if (normalized === 'resolved') return 'resolved';
  if (normalized === 'closed') return 'closed';
  if (normalized === 'open') return 'open';
  return normalized;
};

const listTickets = async (req, res) => {
  const collegeId = req.collegeId;
  const where = { collegeId };
  if (req.user?.userType === 'student') {
    where.sender = req.user.id;
  }
  let items = await prisma.ticket.findMany({
    where,
    orderBy: { createdAt: 'desc' }
  });

  if (req.user?.userType === 'admin') {
    const admin = await prisma.admin.findFirst({
      where: { id: req.user.id, collegeId },
      select: { id: true, activeRole: true, mainRole: true, roles: true, department: true }
    });
    if (!admin) {
      items = [];
    } else {
      items = items.filter((item) => shouldAdminReceiveTicket({ ticket: item, admin }));
    }
  }

  const payload = items.map((item) => ({
    ...item,
    status: normalizeStatus(item.status)
  }));
  await trackEvent(req, {
    module: 'tickets',
    action: 'list_viewed',
    entity: 'ticket',
    status: 'success',
    metadata: { count: payload.length }
  });
  return res.json(payload);
};

const createTicket = async (req, res) => {
  const collegeId = req.collegeId;
  const { subject, category, message, priority } = req.body;
  if (!subject || !message) {
    return res.status(400).json({ message: 'Subject and message are required' });
  }
  const assignedTo =
    typeof req.body?.assignedTo === 'string' && req.body.assignedTo.trim().length > 0
      ? req.body.assignedTo.trim()
      : suggestAssignedDesk({ subject, category, message, priority });

  const ticket = await prisma.ticket.create({
    data: {
      collegeId,
      subject,
      category,
      message,
      priority,
      assignedTo,
      status: normalizeStatus(req.body?.status || 'open'),
      sender: req.user?.id || 'student'
    }
  });
  await trackEvent(req, {
    module: 'tickets',
    action: 'create',
    entity: 'ticket',
    entityId: ticket.id,
    status: ticket.status || 'open',
    metadata: { category: ticket.category, priority: ticket.priority }
  });
  await createAuditLog(req, {
    action: 'TICKET_CREATED',
    entity: 'ticket',
    entityId: ticket.id,
    metadata: { category: ticket.category, priority: ticket.priority }
  });
  const adminUsers = await notifyTicketDesk({
    collegeId,
    message: `New ticket submitted: ${ticket.subject}`,
    payload: {
      ticketId: ticket.id,
      status: ticket.status,
      priority: ticket.priority,
      category: ticket.category,
      assignedTo: ticket.assignedTo
    },
    ticket
  });
  emitRealtime(req, {
    collegeId,
    event: 'tickets:created',
    payload: { ticketId: ticket.id, subject: ticket.subject, status: ticket.status, priority: ticket.priority },
    userIds: [ticket.sender, ...adminUsers]
  });
  return res.status(201).json(ticket);
};

const updateTicket = async (req, res) => {
  if (req.user?.userType !== 'admin') {
    return res.status(403).json({ message: 'Only admins can update ticket status' });
  }
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['status', 'assignedTo', 'priority'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  if (payload.status) {
    payload.status = normalizeStatus(payload.status);
  }

  const existing = await prisma.ticket.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Ticket not found' });
  const ticket = await prisma.ticket.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'tickets',
    action: 'update',
    entity: 'ticket',
    entityId: ticket.id,
    status: ticket.status,
    metadata: payload
  });
  await createAuditLog(req, {
    action: 'TICKET_UPDATED',
    entity: 'ticket',
    entityId: ticket.id,
    metadata: payload
  });
  await prisma.notification.create({
    data: {
      collegeId,
      userId: ticket.sender,
      title: 'Ticket status update',
      message: `Your ticket "${ticket.subject}" is now ${ticket.status}.`,
      type: 'tickets',
      metadata: { ticketId: ticket.id, status: ticket.status }
    }
  });
  emitRealtime(req, {
    collegeId,
    event: 'tickets:updated',
    payload: { ticketId: ticket.id, status: ticket.status, assignedTo: ticket.assignedTo },
    userIds: [ticket.sender, ticket.assignedTo]
  });
  return res.json(ticket);
};

const addResponse = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const { text } = req.body;
  if (!text) return res.status(400).json({ message: 'Response text required' });

  const ticket = await prisma.ticket.findFirst({ where: { id, collegeId } });
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (req.user?.userType === 'student' && ticket.sender !== req.user.id) {
    return res.status(403).json({ message: 'You can only respond to your own ticket' });
  }

  const responses = Array.isArray(ticket.responses) ? ticket.responses : [];
  const currentStatus = normalizeStatus(ticket.status);
  const nextStatus = currentStatus === 'open' ? 'in_progress' : currentStatus;
  const updated = await prisma.ticket.update({
    where: { id },
    data: {
      status: nextStatus,
      responses: [
        ...responses,
        { by: req.user?.id || 'admin', time: new Date(), text }
      ]
    }
  });

  await trackEvent(req, {
    module: 'tickets',
    action: 'respond',
    entity: 'ticket',
    entityId: updated.id,
    status: updated.status,
    metadata: { responseCount: updated.responses?.length || 0 }
  });
  await createAuditLog(req, {
    action: 'TICKET_RESPONDED',
    entity: 'ticket',
    entityId: updated.id,
    metadata: { responseCount: updated.responses?.length || 0 }
  });
  const adminUsers = await notifyTicketDesk({
    collegeId,
    message: `New response on ticket: ${updated.subject}`,
    payload: {
      ticketId: updated.id,
      status: updated.status,
      category: updated.category,
      assignedTo: updated.assignedTo
    },
    ticket: updated
  });
  emitRealtime(req, {
    collegeId,
    event: 'tickets:responded',
    payload: {
      ticketId: updated.id,
      status: updated.status,
      responseCount: updated.responses?.length || 0
    },
    userIds: [updated.sender, ...adminUsers]
  });

  return res.json(updated);
};

module.exports = {
  listTickets,
  createTicket,
  updateTicket,
  addResponse
};
