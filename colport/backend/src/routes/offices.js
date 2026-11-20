const express = require('express');
const { prisma } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');
const { trackEvent } = require('../utils/trackEvent');
const { resources, byKey, LEADERSHIP } = require('../offices/definitions');
const { canRead, createHandlers, describeResource, hasAnyRole } = require('../offices/officeResource');

const router = express.Router();
router.use(requireAuth, requireAdmin, collegeMiddleware);

const handlers = new Map(resources.map((resource) => [resource.key, createHandlers(resource, { prisma, trackEvent })]));

/** The record types this person can open, with the fields Adboard needs to draw them. */
router.get('/_meta', (req, res) => {
  res.json(resources.filter((resource) => canRead(resource, req.user)).map((resource) => describeResource(resource, req.user)));
});

/** The system audit trail, for the auditor's review. Read-only by design. */
router.get('/audit-log', async (req, res) => {
  if (!hasAnyRole(req.user, ['auditor', ...LEADERSHIP])) return res.status(403).json({ message: 'Forbidden' });
  const rows = await prisma.auditLog.findMany({
    where: { collegeId: req.collegeId },
    orderBy: { createdAt: 'desc' },
    take: 500
  });
  res.json(rows.map(({ metadata, updatedAt, ...row }) => row));
});

const resourceHandlers = (req, res, next) => {
  const resource = byKey.get(req.params.resource);
  if (!resource) return res.status(404).json({ message: 'Unknown office record type' });
  req.officeHandlers = handlers.get(resource.key);
  return next();
};

router.get('/:resource', resourceHandlers, (req, res) => req.officeHandlers.list(req, res));
router.post('/:resource', resourceHandlers, (req, res) => req.officeHandlers.create(req, res));
router.patch('/:resource/:id', resourceHandlers, (req, res) => req.officeHandlers.update(req, res));

module.exports = router;
