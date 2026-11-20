const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const listCommittees = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.committeeReport.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'committees',
    action: 'list_viewed',
    entity: 'committee_report',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createCommittee = async (req, res) => {
  const collegeId = req.collegeId;
  const { name, report, status, fileUrl } = req.body;
  if (!name || !report) {
    return res.status(400).json({ message: 'name and report are required' });
  }
  const item = await prisma.committeeReport.create({
    data: {
      collegeId,
      name,
      report,
      status: status || 'Open',
      fileUrl
    }
  });
  await trackEvent(req, {
    module: 'committees',
    action: 'report_created',
    entity: 'committee_report',
    entityId: item.id,
    status: item.status
  });
  return res.status(201).json(item);
};

module.exports = { listCommittees, createCommittee };
