const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const parseRange = ({ range, start, end }) => {
  const now = new Date();
  const normalizedRange = (range || '').toString().toLowerCase();

  const parseDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const startDate = parseDate(start);
  const endDate = parseDate(end) || now;
  if (startDate || endDate) {
    return {
      from: startDate || new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000),
      to: endDate,
      label: startDate ? `${startDate.toDateString()} - ${endDate.toDateString()}` : `Until ${endDate.toDateString()}`
    };
  }

  let days = 30;
  if (normalizedRange.includes('today')) days = 1;
  if (normalizedRange.includes('7')) days = 7;
  if (normalizedRange.includes('90')) days = 90;
  if (normalizedRange.includes('30')) days = 30;

  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    from,
    to: now,
    label: range || `Last ${days} days`
  };
};

const formatEvent = (event) => ({
  id: event.id,
  title: event.action,
  detail: [event.module, event.entity, event.status].filter(Boolean).join(' · '),
  time: new Date(event.createdAt).toLocaleString(),
  createdAt: event.createdAt,
  userId: event.userId,
  source: event.source || null,
  module: event.module,
  action: event.action,
  status: event.status,
  userType: event.userType,
  userRole: event.userRole,
  entity: event.entity,
  entityId: event.entityId
});

const overview = async (req, res) => {
  const collegeId = req.collegeId;
  const { from, to, label } = parseRange(req.query || {});

  const eventWhere = {
    collegeId,
    createdAt: { gte: from, lte: to }
  };

  const paymentWhere = {
    collegeId,
    createdAt: { gte: from, lte: to }
  };

  const [
    studentCount,
    adminCount,
    payments,
    tickets,
    recentEvents,
    moduleUsageRows,
    activityEvents
  ] = await Promise.all([
    prisma.student.count({ where: { collegeId, status: 'active' } }),
    prisma.admin.count({ where: { collegeId, status: 'active' } }),
    prisma.payment.findMany({ where: paymentWhere }),
    prisma.ticket.findMany({ where: { collegeId } }),
    prisma.analyticsEvent.findMany({
      where: eventWhere,
      orderBy: { createdAt: 'desc' },
      take: 12
    }),
    prisma.analyticsEvent.groupBy({
      by: ['module'],
      where: eventWhere,
      _count: { _all: true }
    }),
    prisma.analyticsEvent.findMany({
      where: eventWhere,
      select: { createdAt: true, module: true },
      take: 5000
    })
  ]);

  const totalPayments = payments.length;
  const successPayments = payments.filter((p) => p.status === 'success').length;
  const pendingPayments = payments.filter((p) => p.status === 'pending').length;
  const failedPayments = payments.filter((p) => p.status === 'failed').length;

  const resolvedTickets = tickets.filter((ticket) => ticket.status === 'resolved');
  const avgTicketDays = resolvedTickets.length
    ? resolvedTickets.reduce((sum, ticket) => {
        const created = new Date(ticket.createdAt).getTime();
        const updated = new Date(ticket.updatedAt || ticket.createdAt).getTime();
        return sum + (updated - created) / (1000 * 60 * 60 * 24);
      }, 0) / resolvedTickets.length
    : 0;

  const moduleTotals = moduleUsageRows
    .filter((row) => row.module)
    .map((row) => ({ label: row.module, count: row._count._all }));
  const moduleTotalCount = moduleTotals.reduce((sum, item) => sum + item.count, 0) || 1;
  const moduleUsage = moduleTotals
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((item) => ({
      label: item.label,
      value: Math.round((item.count / moduleTotalCount) * 100)
    }));

  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayCounts = new Map(dayLabels.map((label) => [label, 0]));
  activityEvents.forEach((event) => {
    const dayLabel = new Date(event.createdAt).toLocaleDateString('en-GB', { weekday: 'short' });
    if (dayCounts.has(dayLabel)) {
      dayCounts.set(dayLabel, dayCounts.get(dayLabel) + 1);
    }
  });
  const maxCount = Math.max(...Array.from(dayCounts.values()), 0) || 1;
  const activity = dayLabels.map((label) => ({
    label,
    value: Math.round((dayCounts.get(label) / maxCount) * 100)
  }));

  const events = recentEvents.map(formatEvent);

  const recentPayments = await prisma.payment.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' },
    take: 5
  });

  await trackEvent(req, {
    module: 'analytics',
    action: 'overview_viewed',
    entity: 'analytics_overview',
    status: 'success',
    metadata: { range: label }
  });

  return res.json({
    college: collegeId,
    range: label,
    kpis: [
      { label: 'Active students', value: studentCount.toLocaleString(), trend: '+0%' },
      { label: 'Active admins', value: adminCount.toLocaleString(), trend: '+0%' },
      { label: 'Payments success', value: `${totalPayments ? Math.round((successPayments / totalPayments) * 100) : 0}%`, trend: '+0%' },
      { label: 'Avg ticket time', value: `${avgTicketDays.toFixed(1)} days`, trend: '+0 days' }
    ],
    paymentSplit: [
      { label: 'Successful', value: totalPayments ? Math.round((successPayments / totalPayments) * 100) : 0 },
      { label: 'Failed', value: totalPayments ? Math.round((failedPayments / totalPayments) * 100) : 0 },
      { label: 'Pending', value: totalPayments ? Math.round((pendingPayments / totalPayments) * 100) : 0 }
    ],
    moduleUsage,
    activity,
    events,
    payments: recentPayments.map((payment) => ({
      id: payment.reference,
      student: payment.studentId,
      amount: `GHS ${payment.amount}`,
      status: payment.status === 'success' ? 'Success' : payment.status === 'pending' ? 'Pending' : 'Failed',
      time: payment.createdAt ? new Date(payment.createdAt).toLocaleTimeString() : ''
    }))
  });
};

const listEvents = async (req, res) => {
  const collegeId = req.collegeId;
  const { from, to } = parseRange(req.query || {});

  const where = {
    collegeId,
    createdAt: { gte: from, lte: to }
  };

  if (req.query.module) where.module = req.query.module;
  if (req.query.action) where.action = req.query.action;
  if (req.query.userType) where.userType = req.query.userType;
  if (req.query.status) where.status = req.query.status;

  const take = Math.min(Number(req.query.limit) || 100, 2000);
  const skip = Number(req.query.offset) || 0;

  const [items, total] = await Promise.all([
    prisma.analyticsEvent.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take
    }),
    prisma.analyticsEvent.count({ where })
  ]);

  await trackEvent(req, {
    module: 'analytics',
    action: 'events_viewed',
    entity: 'analytics_event',
    status: 'success',
    metadata: { total }
  });

  return res.json({
    total,
    items: items.map(formatEvent)
  });
};

const logEvent = async (req, res) => {
  const { module, action, entity, entityId, status, metadata, source } = req.body || {};
  if (!action) {
    return res.status(400).json({ message: 'action is required' });
  }

  const event = await trackEvent(req, {
    module,
    action,
    entity,
    entityId,
    status,
    metadata,
    source
  });

  return res.status(201).json(event || { success: true });
};

module.exports = { overview, listEvents, logEvent };


