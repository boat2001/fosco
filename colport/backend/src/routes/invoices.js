const express = require('express');
const { getInvoiceById } = require('../controllers/paymentsController');
const { requireAuth } = require('../middleware/auth');
const { collegeMiddleware } = require('../middleware/college');
const { requireModuleAccess } = require('../middleware/roles');

const router = express.Router();

router.get(
  '/:id',
  requireAuth,
  collegeMiddleware,
  requireModuleAccess('payments', { allowStudent: true }),
  getInvoiceById
);

module.exports = router;
