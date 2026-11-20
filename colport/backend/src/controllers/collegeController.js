const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const getCollege = async (req, res) => {
  const code = req.collegeId;
  if (!code) return res.status(400).json({ message: 'collegeId is required' });

  const college = await prisma.college.findUnique({ where: { code } });
  if (!college) return res.status(404).json({ message: 'College not found' });

  await trackEvent(req, {
    module: 'colleges',
    action: 'college_viewed',
    entity: 'college',
    entityId: college.id,
    status: 'success'
  });

  return res.json(college);
};

const listColleges = async (req, res) => {
  const items = await prisma.college.findMany({
    orderBy: { name: 'asc' }
  });

  await trackEvent(req, {
    module: 'colleges',
    action: 'list_viewed',
    entity: 'college',
    status: 'success',
    metadata: { count: items.length }
  });

  return res.json(items);
};

module.exports = { getCollege, listColleges };
