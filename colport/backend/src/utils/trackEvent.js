const { prisma } = require('../config/db');

const resolveSource = (req) => {
  const headerSource =
    req.header('X-Client-Source') ||
    req.header('x-client-source') ||
    req.header('X-App-Source') ||
    req.header('x-app-source');
  if (headerSource) return headerSource;
  const origin = req.header('Origin') || req.header('origin');
  if (origin) return origin;
  return 'api';
};

const resolveCollegeId = (req, fallback) =>
  fallback || req.collegeId || req.body?.collegeId || req.query?.collegeId || null;

const trackEvent = async (req, payload = {}) => {
  try {
    const collegeId = resolveCollegeId(req, payload.collegeId);
    if (!collegeId || !payload.action) return null;

    const event = {
      collegeId,
      userId: payload.userId || req.user?.id,
      userType: payload.userType || req.user?.userType,
      userRole: payload.userRole || req.user?.activeRole || req.user?.mainRole,
      module: payload.module || null,
      action: payload.action,
      entity: payload.entity || null,
      entityId: payload.entityId || null,
      status: payload.status || null,
      source: payload.source || resolveSource(req),
      ip: req.ip,
      userAgent: req.header('User-Agent') || null,
      metadata: payload.metadata || null
    };

    return await prisma.analyticsEvent.create({ data: event });
  } catch (error) {
    console.warn('Analytics event tracking failed', error?.message || error);
    return null;
  }
};

module.exports = { trackEvent };
