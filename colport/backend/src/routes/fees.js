const express = require('express');
const { getFeesSummary, listFeeItems, createFeeItem, updateFeeItem } = require('../controllers/feeController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/summary', requireAuth, collegeMiddleware, getFeesSummary);
router.get('/items', requireAuth, requireAdmin, collegeMiddleware, listFeeItems);
router.post('/items', requireAuth, requireAdmin, collegeMiddleware, createFeeItem);
router.patch('/items/:id', requireAuth, requireAdmin, collegeMiddleware, updateFeeItem);

module.exports = router;
