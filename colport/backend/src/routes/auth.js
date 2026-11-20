const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  loginAdmin,
  loginStudent,
  requestAdminOtp,
  verifyAdminOtp,
  setAdminPassword,
  requestStudentOtp,
  verifyStudentOtp,
  setStudentPassword,
  refresh,
  changePassword,
  switchRole,
  logout,
  portalLogin,
  exchangeHandoff
} = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again later.' }
});

router.post('/admin/login', authLimiter, loginAdmin);
router.post('/admin/request-otp', authLimiter, requestAdminOtp);
router.post('/admin/verify-otp', authLimiter, verifyAdminOtp);
router.post('/admin/set-password', authLimiter, setAdminPassword);
router.post('/student/login', authLimiter, loginStudent);
router.post('/student/request-otp', authLimiter, requestStudentOtp);
router.post('/student/verify-otp', authLimiter, verifyStudentOtp);
router.post('/student/set-password', authLimiter, setStudentPassword);
router.post('/refresh', authLimiter, refresh);
// Sign-in from a college website, handed to Howfar or Adboard with a one-time code.
router.post('/portal/login', authLimiter, portalLogin);
router.post('/handoff/exchange', authLimiter, exchangeHandoff);
router.post('/change-password', requireAuth, changePassword);
router.post('/switch-role', requireAuth, switchRole);
router.post('/logout', requireAuth, logout);

module.exports = router;
