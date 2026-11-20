const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const listRequests = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.itRequest.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'it',
    action: 'requests_viewed',
    entity: 'it_request',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createRequest = async (req, res) => {
  const collegeId = req.collegeId;
  const { title, priority, owner } = req.body;
  if (!title) return res.status(400).json({ message: 'title is required' });
  const item = await prisma.itRequest.create({
    data: {
      collegeId,
      title,
      priority: priority || 'Medium',
      owner: owner || 'IT Desk',
      status: 'Open'
    }
  });
  await trackEvent(req, {
    module: 'it',
    action: 'request_created',
    entity: 'it_request',
    entityId: item.id,
    status: item.status
  });
  return res.status(201).json(item);
};

const updateRequest = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['priority', 'owner', 'status', 'title'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  const existing = await prisma.itRequest.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'IT request not found' });
  const item = await prisma.itRequest.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'it',
    action: 'request_updated',
    entity: 'it_request',
    entityId: item.id,
    status: item.status,
    metadata: payload
  });
  return res.json(item);
};

const listDeployments = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.itDeployment.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'it',
    action: 'deployments_viewed',
    entity: 'it_deployment',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createDeployment = async (req, res) => {
  const collegeId = req.collegeId;
  const { name, environment, status } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  const item = await prisma.itDeployment.create({
    data: {
      collegeId,
      name,
      environment: environment || 'Staging',
      status: status || 'Pending'
    }
  });
  await trackEvent(req, {
    module: 'it',
    action: 'deployment_created',
    entity: 'it_deployment',
    entityId: item.id,
    status: item.status
  });
  return res.status(201).json(item);
};

module.exports = {
  listRequests,
  createRequest,
  updateRequest,
  listDeployments,
  createDeployment
};
