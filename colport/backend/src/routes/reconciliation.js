const express = require('express');
const {
  listReconciliation,
  createReconciliation,
  updateReconciliation
} = require('../controllers/reconciliationController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, collegeMiddleware, listReconciliation);
router.post('/', requireAuth, requireAdmin, collegeMiddleware, createReconciliation);
router.patch('/:id', requireAuth, requireAdmin, collegeMiddleware, updateReconciliation);

module.exports = router;
