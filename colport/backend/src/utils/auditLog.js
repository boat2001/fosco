const { prisma } = require('../config/db');

const createAuditLog = async (req, payload = {}) => {
  const collegeId = payload.collegeId || req.collegeId || req.user?.collegeId;
  if (!collegeId) return null;
  if (!payload.action || !payload.entity) return null;

  try {
    return await prisma.auditLog.create({
      data: {
        collegeId,
        actorId: payload.actorId || req.user?.id || 'system',
        actorRole:
          payload.actorRole ||
          req.user?.activeRole ||
          req.user?.mainRole ||
          req.user?.userType ||
          null,
        action: payload.action,
        entityType: payload.entityType || payload.entity,
        entity: payload.entity,
        entityId: payload.entityId || null,
        metadata: payload.metadata || null
      }
    });
  } catch (error) {
    console.warn('Audit log write failed', error?.message || error);
    return null;
  }
};

module.exports = { createAuditLog };
