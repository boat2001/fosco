const { prisma } = require('../config/db');

const getUserModel = (userType) => {
  if (userType === 'admin') return prisma.admin;
  if (userType === 'student') return prisma.student;
  return null;
};

module.exports = { getUserModel };
