const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');

const buildDateLabels = (range) => {
  const labels = [];
  const now = new Date();
  if (range === 'week') {
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      labels.push(date.toLocaleDateString('en-GB', { weekday: 'short' }));
    }
  } else if (range === 'year') {
    for (let i = 11; i >= 0; i -= 1) {
      const date = new Date(now);
      date.setMonth(now.getMonth() - i);
      labels.push(date.toLocaleDateString('en-GB', { month: 'short' }));
    }
  } else {
    for (let i = 3; i >= 0; i -= 1) {
      labels.push(`Week ${4 - i}`);
    }
  }
  return labels;
};

const getFeesTrend = async (req, res) => {
  const collegeId = req.collegeId;
  const range = req.query.range || 'month';
  const payments = await prisma.payment.findMany({
    where: { collegeId, status: 'success' }
  });
  const labels = buildDateLabels(range);

  const data = labels.map((label) => ({ label, value: 0 }));
  payments.forEach((payment) => {
    const date = new Date(payment.createdAt || payment.paidAt || Date.now());
    let key = '';
    if (range === 'week') {
      key = date.toLocaleDateString('en-GB', { weekday: 'short' });
    } else if (range === 'year') {
      key = date.toLocaleDateString('en-GB', { month: 'short' });
    } else {
      const weekNumber = Math.max(1, Math.min(4, Math.ceil(date.getDate() / 7)));
      key = `Week ${weekNumber}`;
    }
    const index = data.findIndex((item) => item.label === key);
    if (index >= 0) data[index].value += payment.amount || 0;
  });

  await trackEvent(req, {
    module: 'charts',
    action: 'fees_trend_viewed',
    entity: 'chart',
    status: 'success',
    metadata: { range }
  });
  res.json(data);
};

const getPaymentDistribution = async (req, res) => {
  const collegeId = req.collegeId;
  const payments = await prisma.payment.findMany({ where: { collegeId } });
  const summary = payments.reduce(
    (acc, item) => {
      const status = item.status || 'pending';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    },
    { success: 0, failed: 0, pending: 0 }
  );

  await trackEvent(req, {
    module: 'charts',
    action: 'payment_distribution_viewed',
    entity: 'chart',
    status: 'success'
  });
  res.json([
    { name: 'Successful', value: summary.success || 0 },
    { name: 'Pending', value: summary.pending || 0 },
    { name: 'Failed', value: summary.failed || 0 }
  ]);
};

const getCategoryAnalysis = async (req, res) => {
  const collegeId = req.collegeId;
  const accounts = await prisma.feeAccount.findMany({ where: { collegeId } });
  const map = new Map();
  accounts.forEach((account) => {
    (account.breakdown || []).forEach((item) => {
      const key = item.name || 'Fee';
      map.set(key, (map.get(key) || 0) + (item.amount || 0));
    });
  });
  const payload = Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  await trackEvent(req, {
    module: 'charts',
    action: 'category_analysis_viewed',
    entity: 'chart',
    status: 'success'
  });
  res.json(payload);
};

const exportChartData = async (req, res) => {
  const { chartType } = req.params;
  if (!chartType) return res.status(400).json({ message: 'chartType is required' });
  await trackEvent(req, {
    module: 'charts',
    action: 'export_requested',
    entity: 'chart',
    status: 'success',
    metadata: { chartType }
  });
  return res.json({ success: true, chartType });
};

module.exports = {
  getFeesTrend,
  getPaymentDistribution,
  getCategoryAnalysis,
  exportChartData
};
