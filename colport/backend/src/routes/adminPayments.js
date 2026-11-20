const express = require('express');
const {
  listAdminPendingPayments,
  listAdminCollectedPayments,
  listAdminRejectedPayments,
  getAdminPaymentDetails,
  verifyAdminPaymentAttempt,
  rejectAdminPaymentAttempt,
  adminPaymentsSummary
} = require('../controllers/paymentsController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');
const { requireModuleAccess, requireRole } = require('../middleware/roles');

const router = express.Router();

const requireAccountsScope = requireRole([
  'accounts_office',
  'finance_office',
  'principal',
  'vice_principal'
]);

router.use(requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('payments'), requireAccountsScope);

router.get('/summary', adminPaymentsSummary);
router.get('/pending', listAdminPendingPayments);
router.get('/collected', listAdminCollectedPayments);
router.get('/rejected', listAdminRejectedPayments);
router.get('/:attemptId', getAdminPaymentDetails);
router.post('/:attemptId/verify', verifyAdminPaymentAttempt);
router.post('/:attemptId/reject', rejectAdminPaymentAttempt);

module.exports = router;
