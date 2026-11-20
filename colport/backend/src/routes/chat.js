const express = require('express');
const {
  listThreads,
  createThread,
  listMessages,
  sendMessage,
  listGroups,
  listMembers,
  toggleGroupMembership
} = require('../controllers/chatController');
const { requireAuth } = require('../middleware/auth');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/threads', requireAuth, collegeMiddleware, listThreads);
router.post('/threads', requireAuth, collegeMiddleware, createThread);
router.get('/threads/:id/messages', requireAuth, collegeMiddleware, listMessages);
router.post('/threads/:id/messages', requireAuth, collegeMiddleware, sendMessage);
router.get('/groups', requireAuth, collegeMiddleware, listGroups);
router.get('/members', requireAuth, collegeMiddleware, listMembers);
router.post('/groups/:id/join', requireAuth, collegeMiddleware, toggleGroupMembership);

module.exports = router;
