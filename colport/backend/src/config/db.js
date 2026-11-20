const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  ...(process.env.COLPORT_DATABASE_URL ? { datasourceUrl: process.env.COLPORT_DATABASE_URL } : {}),
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
});

const connectDb = async () => {
  await prisma.$connect();
};

const closeAllConnections = async () => {
  await prisma.$disconnect();
};

module.exports = { prisma, connectDb, closeAllConnections };
