const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const listApprovals = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.approvalRequest.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'approvals',
    action: 'list_viewed',
    entity: 'approval_request',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createApproval = async (req, res) => {
  const collegeId = req.collegeId;
  const { department, title, amount, requestedBy } = req.body;
  if (!department || !title || amount === undefined) {
    return res.status(400).json({ message: 'department, title, amount are required' });
  }
  const item = await prisma.approvalRequest.create({
    data: {
      collegeId,
      department,
      title,
      amount: Number(amount),
      requestedBy: requestedBy || 'Department',
      status: 'Pending',
      date: new Date().toISOString().slice(0, 10)
    }
  });
  await trackEvent(req, {
    module: 'approvals',
    action: 'request_created',
    entity: 'approval_request',
    entityId: item.id,
    status: item.status
  });
  return res.status(201).json(item);
};

const updateApproval = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['status', 'department', 'title', 'amount', 'requestedBy', 'date'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  const existing = await prisma.approvalRequest.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Approval request not found' });
  const item = await prisma.approvalRequest.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'approvals',
    action: 'request_updated',
    entity: 'approval_request',
    entityId: item.id,
    status: item.status,
    metadata: payload
  });
  return res.json(item);
};

module.exports = { listApprovals, createApproval, updateApproval };
