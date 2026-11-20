const express = require('express');
const {
  listIntakes,
  createAdmissionAccessLink,
  validateAdmissionAccess,
  getApplicationOnboarding,
  createOrUpdateApplication,
  getApplicationByNumber,
  updateApplication,
  finalizeApplication,
  addDocument
} = require('../controllers/admissionsController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');
const { requireModuleAccess } = require('../middleware/roles');

const router = express.Router();

router.get('/', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('admissions'), listIntakes);
router.post('/access-link', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('admissions'), createAdmissionAccessLink);
router.get('/validate-link', optionalAuth, validateAdmissionAccess);
router.post('/applications', optionalAuth, collegeMiddleware, createOrUpdateApplication);
router.get('/applications/:applicationNumber', optionalAuth, collegeMiddleware, getApplicationByNumber);
router.get('/applications/:applicationNumber/onboarding', optionalAuth, collegeMiddleware, getApplicationOnboarding);
router.put('/applications/:id', optionalAuth, collegeMiddleware, updateApplication);
router.post('/applications/:id/finalize', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('admissions'), finalizeApplication);
router.post('/applications/:id/documents', optionalAuth, collegeMiddleware, addDocument);

module.exports = router;
