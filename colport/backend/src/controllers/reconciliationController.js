const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const listReconciliation = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.reconciliationEntry.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'reconciliation',
    action: 'list_viewed',
    entity: 'reconciliation_entry',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createReconciliation = async (req, res) => {
  const collegeId = req.collegeId;
  const { source, statementTotal, systemTotal, date } = req.body;
  const variance = Math.abs(Number(statementTotal || 0) - Number(systemTotal || 0));
  const entry = await prisma.reconciliationEntry.create({
    data: {
      collegeId,
      source: source || 'Bank',
      statementTotal: Number(statementTotal || 0),
      systemTotal: Number(systemTotal || 0),
      variance,
      status: 'Open',
      date: date || new Date().toISOString().slice(0, 10)
    }
  });
  await trackEvent(req, {
    module: 'reconciliation',
    action: 'entry_created',
    entity: 'reconciliation_entry',
    entityId: entry.id,
    status: entry.status
  });
  return res.status(201).json(entry);
};

const updateReconciliation = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['status', 'statementTotal', 'systemTotal', 'variance', 'source', 'date'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  if (payload.statementTotal !== undefined || payload.systemTotal !== undefined) {
    const nextStatement = payload.statementTotal ?? 0;
    const nextSystem = payload.systemTotal ?? 0;
    payload.variance = Math.abs(Number(nextStatement) - Number(nextSystem));
  }
  const existing = await prisma.reconciliationEntry.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Reconciliation entry not found' });
  const entry = await prisma.reconciliationEntry.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'reconciliation',
    action: 'entry_updated',
    entity: 'reconciliation_entry',
    entityId: entry.id,
    status: entry.status,
    metadata: payload
  });
  return res.json(entry);
};

module.exports = { listReconciliation, createReconciliation, updateReconciliation };
