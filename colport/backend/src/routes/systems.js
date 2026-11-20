const express = require('express');
const {
  listAccess,
  updateAccess,
  listIntegrations,
  updateIntegration,
  listBackups,
  createBackup
} = require('../controllers/systemsController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/users', requireAuth, requireAdmin, collegeMiddleware, listAccess);
router.patch('/users/:id', requireAuth, requireAdmin, collegeMiddleware, updateAccess);
router.get('/integrations', requireAuth, requireAdmin, collegeMiddleware, listIntegrations);
router.patch('/integrations/:id', requireAuth, requireAdmin, collegeMiddleware, updateIntegration);
router.get('/backups', requireAuth, requireAdmin, collegeMiddleware, listBackups);
router.post('/backups', requireAuth, requireAdmin, collegeMiddleware, createBackup);

module.exports = router;
