const express = require('express');
const { listApprovals, createApproval, updateApproval } = require('../controllers/approvalsController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, collegeMiddleware, listApprovals);
router.post('/', requireAuth, requireAdmin, collegeMiddleware, createApproval);
router.patch('/:id', requireAuth, requireAdmin, collegeMiddleware, updateApproval);

module.exports = router;
