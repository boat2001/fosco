const express = require('express');
const {
  getFeesTrend,
  getPaymentDistribution,
  getCategoryAnalysis,
  exportChartData
} = require('../controllers/chartsController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/fees-trend', requireAuth, requireAdmin, collegeMiddleware, getFeesTrend);
router.get('/payment-distribution', requireAuth, requireAdmin, collegeMiddleware, getPaymentDistribution);
router.get('/category-analysis', requireAuth, requireAdmin, collegeMiddleware, getCategoryAnalysis);
router.get('/export/:chartType', requireAuth, requireAdmin, collegeMiddleware, exportChartData);

module.exports = router;
