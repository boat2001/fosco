const express = require('express');
const { overview, listEvents, logEvent } = require('../controllers/analyticsController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/overview', requireAuth, requireAdmin, collegeMiddleware, overview);
router.get('/events', requireAuth, requireAdmin, collegeMiddleware, listEvents);
router.post('/events', requireAuth, collegeMiddleware, logEvent);

module.exports = router;
