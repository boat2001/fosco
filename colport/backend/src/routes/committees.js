const express = require('express');
const { listCommittees, createCommittee } = require('../controllers/committeesController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, collegeMiddleware, listCommittees);
router.post('/', requireAuth, requireAdmin, collegeMiddleware, createCommittee);

module.exports = router;
