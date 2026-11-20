const express = require('express');
const {
  initializePayment,
  initiatePaystackPayment,
  submitProof,
  listChannels,
  getCurrentInvoice,
  createInvoice,
  listPaymentHistory,
  confirmAttempt,
  cancelAttemptByReference,
  getAttemptByReference,
  handleWebhook,
  listPayments,
  recordPayment,
  updatePaymentStatus
} = require('../controllers/paymentsController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');
const { requireModuleAccess } = require('../middleware/roles');

const router = express.Router();

router.post(
  '/initialize',
  optionalAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true, allowAnonymous: true }),
  initializePayment
);
router.post(
  '/initiate-paystack',
  optionalAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true, allowAnonymous: true }),
  initiatePaystackPayment
);
router.post(
  '/submit-proof',
  requireAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true }),
  submitProof
);
router.get(
  '/channels',
  requireAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true }),
  listChannels
);
router.get(
  '/invoice/current',
  requireAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true }),
  getCurrentInvoice
);
router.post(
  '/invoices',
  requireAuth,
  requireAdmin,
  collegeMiddleware,
  requireModuleAccess('payments'),
  createInvoice
);
router.get(
  '/history',
  requireAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true }),
  listPaymentHistory
);
router.get(
  '/reference/:reference',
  requireAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true }),
  getAttemptByReference
);
router.post(
  '/cancel/:reference',
  requireAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true }),
  cancelAttemptByReference
);
router.post(
  '/confirm/:attemptId',
  requireAuth,
  requireAdmin,
  collegeMiddleware,
  requireModuleAccess('payments'),
  confirmAttempt
);
router.post('/webhook', handleWebhook);
router.get('/', requireAuth, collegeMiddleware, requireModuleAccess('payments', { allowStudent: true }), listPayments);
router.post('/', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('payments'), recordPayment);
router.patch('/:id', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('payments'), updatePaymentStatus);

module.exports = router;
