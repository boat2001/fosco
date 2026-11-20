const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const listAccess = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.systemAccess.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'systems',
    action: 'access_viewed',
    entity: 'system_access',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const updateAccess = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['access', 'role', 'name'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  const existing = await prisma.systemAccess.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Access record not found' });
  const item = await prisma.systemAccess.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'systems',
    action: 'access_updated',
    entity: 'system_access',
    entityId: item.id,
    status: item.access
  });
  return res.json(item);
};

const listIntegrations = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.systemIntegration.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'systems',
    action: 'integrations_viewed',
    entity: 'system_integration',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const updateIntegration = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['status', 'owner', 'name'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  const existing = await prisma.systemIntegration.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Integration not found' });
  const item = await prisma.systemIntegration.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'systems',
    action: 'integration_updated',
    entity: 'system_integration',
    entityId: item.id,
    status: item.status
  });
  return res.json(item);
};

const listBackups = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.systemBackup.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'systems',
    action: 'backups_viewed',
    entity: 'system_backup',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createBackup = async (req, res) => {
  const collegeId = req.collegeId;
  const { name, frequency, nextRun } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  const item = await prisma.systemBackup.create({
    data: {
      collegeId,
      name,
      frequency: frequency || 'Weekly',
      nextRun
    }
  });
  await trackEvent(req, {
    module: 'systems',
    action: 'backup_created',
    entity: 'system_backup',
    entityId: item.id,
    status: item.frequency
  });
  return res.status(201).json(item);
};

module.exports = {
  listAccess,
  updateAccess,
  listIntegrations,
  updateIntegration,
  listBackups,
  createBackup
};
