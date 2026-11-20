const express = require('express');
const {
  listTickets,
  createTicket,
  updateTicket,
  addResponse
} = require('../controllers/ticketController');
const { requireAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/authorize');
const { collegeMiddleware } = require('../middleware/college');
const { requireModuleAccess } = require('../middleware/roles');

const router = express.Router();

router.get('/', requireAuth, collegeMiddleware, requireModuleAccess('tickets', { allowStudent: true }), listTickets);
router.post('/', requireAuth, collegeMiddleware, requireModuleAccess('tickets', { allowStudent: true }), createTicket);
router.patch('/:id', requireAuth, requireAdmin, collegeMiddleware, requireModuleAccess('tickets'), updateTicket);
router.post('/:id/responses', requireAuth, collegeMiddleware, requireModuleAccess('tickets', { allowStudent: true }), addResponse);

module.exports = router;
