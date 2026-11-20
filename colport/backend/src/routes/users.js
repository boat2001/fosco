const express = require('express');
const {
  getMe,
  updateMe,
  getSettings,
  updateSettings,
  getSessions,
  revokeSession,
  deleteMe
} = require('../controllers/userController');
const { switchRole } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateMe);
router.get('/me/settings', requireAuth, getSettings);
router.put('/me/settings', requireAuth, updateSettings);
router.get('/me/sessions', requireAuth, getSessions);
router.delete('/me/sessions/:id', requireAuth, revokeSession);
router.post('/me/switch-role', requireAuth, switchRole);
router.delete('/me', requireAuth, deleteMe);

module.exports = router;
