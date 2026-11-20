const { prisma } = require('../config/db');

const collegeMiddleware = async (req, res, next) => {
  const headerCollege = req.header('X-College-Id') || req.header('x-college-id');
  const userCollege = req.user?.collegeId;
  const collegeId = userCollege || headerCollege || req.query.collegeId;

  if (!collegeId) {
    return res.status(400).json({ message: 'collegeId is required' });
  }

  // A collegeId taken from an authenticated user's JWT is already trustworthy
  // (it came from their own DB record at login). Anything sourced from a
  // header or query param (used by anonymous/optional-auth routes such as
  // payment initialize or admission signup) has not been verified yet, so it
  // must be checked against a real, active College before being trusted.
  if (!userCollege) {
    try {
      const college = await prisma.college.findUnique({
        where: { code: String(collegeId).toLowerCase() },
        select: { code: true, status: true }
      });
      if (!college || college.status !== 'active') {
        return res.status(400).json({ message: 'Unknown or inactive college' });
      }
      req.collegeId = college.code;
      return next();
    } catch (error) {
      return res.status(500).json({ message: 'Failed to resolve college' });
    }
  }

  req.collegeId = collegeId;
  next();
};

module.exports = { collegeMiddleware };
