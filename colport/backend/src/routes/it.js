const express = require('express');
const {
  listRequests,
  createRequest,
  updateRequest,
  listDeployments,
  createDeployment
} = require('../controllers/itController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/requests', requireAuth, requireAdmin, collegeMiddleware, listRequests);
router.post('/requests', requireAuth, requireAdmin, collegeMiddleware, createRequest);
router.patch('/requests/:id', requireAuth, requireAdmin, collegeMiddleware, updateRequest);
router.get('/deployments', requireAuth, requireAdmin, collegeMiddleware, listDeployments);
router.post('/deployments', requireAuth, requireAdmin, collegeMiddleware, createDeployment);

module.exports = router;
