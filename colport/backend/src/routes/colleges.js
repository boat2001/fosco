const express = require('express');
const { getCollege, listColleges } = require('../controllers/collegeController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, listColleges);
router.get('/me', requireAuth, collegeMiddleware, getCollege);

module.exports = router;
