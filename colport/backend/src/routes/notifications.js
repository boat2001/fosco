const express = require('express');
const { listNotifications, markRead, markAllRead } = require('../controllers/notificationController');
const { requireAuth } = require('../middleware/auth');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/', requireAuth, collegeMiddleware, listNotifications);
router.post('/read-all', requireAuth, collegeMiddleware, markAllRead);
router.patch('/:id/read', requireAuth, collegeMiddleware, markRead);
router.patch('/:id', requireAuth, collegeMiddleware, markRead);

module.exports = router;
