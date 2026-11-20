const express = require('express');
const { listStaff, updateStaff } = require('../controllers/staffController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, collegeMiddleware, listStaff);
router.patch('/:id', requireAuth, requireAdmin, collegeMiddleware, updateStaff);

module.exports = router;
