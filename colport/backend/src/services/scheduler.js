const { prisma } = require('../config/db');
const { emitRealtime } = require('../utils/realtime');

const publishScheduledAnnouncements = async (app) => {
  const now = new Date();
  const dueItems = await prisma.announcement.findMany({
    where: { status: 'scheduled', scheduleAt: { lte: now } }
  });
  if (!dueItems.length) return;

  const ids = dueItems.map((item) => item.id);
  await prisma.announcement.updateMany({
    where: { id: { in: ids } },
    data: { status: 'published', publishedAt: now }
  });

  dueItems.forEach((item) => {
    emitRealtime(
      { app },
      {
        collegeId: item.collegeId,
        event: 'announcements:published',
        payload: { id: item.id, title: item.title, status: 'published' }
      }
    );
  });
};

const startSchedulers = (app) => {
  const intervalMs = Number(process.env.SCHEDULER_INTERVAL_MS || 60_000);
  const timer = setInterval(async () => {
    try {
      await publishScheduledAnnouncements(app);
    } catch (error) {
      console.error('Scheduler error', error?.message || error);
    }
  }, intervalMs);
  if (typeof timer.unref === 'function') timer.unref();
  return () => clearInterval(timer);
};

module.exports = { startSchedulers };
