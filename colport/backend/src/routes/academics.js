const express = require('express');
const { getSchedule, getSummary, createSchedule, updateSchedule, deleteSchedule } = require('../controllers/academicsController');
const { requireAuth } = require('../middleware/auth');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/schedule', requireAuth, collegeMiddleware, getSchedule);
router.get('/summary', requireAuth, collegeMiddleware, getSummary);
router.post('/schedule', requireAuth, collegeMiddleware, createSchedule);
router.patch('/schedule/:id', requireAuth, collegeMiddleware, updateSchedule);
router.delete('/schedule/:id', requireAuth, collegeMiddleware, deleteSchedule);

module.exports = router;
