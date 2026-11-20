const express = require('express');
const {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  feedAnnouncements,
  getAnnouncementAttachments,
  markRead
} = require('../controllers/announcementController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');
const { requireModuleAccess } = require('../middleware/roles');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('announcements'), listAnnouncements);
router.post('/', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('announcements'), createAnnouncement);
router.patch('/:id', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('announcements'), updateAnnouncement);
router.get('/feed', requireAuth, collegeMiddleware, requireModuleAccess('announcements', { allowStudent: true }), feedAnnouncements);
router.get('/:id/attachments', requireAuth, collegeMiddleware, requireModuleAccess('announcements', { allowStudent: true }), getAnnouncementAttachments);
router.post('/:id/read', requireAuth, collegeMiddleware, requireModuleAccess('announcements', { allowStudent: true }), markRead);

module.exports = router;
