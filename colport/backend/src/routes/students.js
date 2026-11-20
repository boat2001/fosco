const express = require('express');
const { overview, listStudents, updateStudent } = require('../controllers/studentController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');

const router = express.Router();

router.get('/overview', requireAuth, collegeMiddleware, overview);
router.get('/', requireAuth, requireAdmin, collegeMiddleware, listStudents);
router.patch('/:id', requireAuth, requireAdmin, collegeMiddleware, updateStudent);

module.exports = router;
