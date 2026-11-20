const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const hpp = require('hpp');
const { prisma } = require('./config/db');
const { patchExpressAsyncErrors } = require('./utils/patchExpressAsyncErrors');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const announcementRoutes = require('./routes/announcements');
const ticketRoutes = require('./routes/tickets');
const chatRoutes = require('./routes/chat');
const feeRoutes = require('./routes/fees');
const invoiceRoutes = require('./routes/invoices');
const paymentRoutes = require('./routes/payments');
const adminPaymentRoutes = require('./routes/adminPayments');
const notificationRoutes = require('./routes/notifications');
const academicsRoutes = require('./routes/academics');
const chartsRoutes = require('./routes/charts');
const analyticsRoutes = require('./routes/analytics');
const studentRoutes = require('./routes/students');
const approvalsRoutes = require('./routes/approvals');
const reconciliationRoutes = require('./routes/reconciliation');
const systemsRoutes = require('./routes/systems');
const itRoutes = require('./routes/it');
const admissionsRoutes = require('./routes/admissions');
const committeesRoutes = require('./routes/committees');
const staffRoutes = require('./routes/staff');
const collegesRoutes = require('./routes/colleges');
const officesRoutes = require('./routes/offices');
const { errorHandler } = require('./middleware/error');

const app = express();
patchExpressAsyncErrors();

// One proxy (Vercel's) in front in production; trusting more would let clients spoof their IP past rate limits.
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);

app.use(helmet());
const rawOrigins = process.env.CORS_ORIGINS || '';
const allowedOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// The portal, Howfar and Adboard are served from the API's own origin, so their
// requests are same-origin whatever host they are opened on; CORS_ORIGINS lists
// only the separate origins (another frontend host, mobile builds) also allowed.
const isSameOrigin = (origin, req) => {
  try {
    return new URL(origin).host === req.get('host');
  } catch {
    return false;
  }
};

app.use(
  cors((req, callback) => {
    const origin = req.get('origin');
    const allowed =
      !origin ||
      isSameOrigin(origin, req) ||
      (allowedOrigins.length === 0 && process.env.NODE_ENV !== 'production') ||
      allowedOrigins.includes(origin);
    if (!allowed) return callback(new Error('Not allowed by CORS'));
    callback(null, {
      origin: true,
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-College-Id', 'X-Client-Source', 'X-App-Source']
    });
  })
);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.API_RATE_LIMIT_MAX || 300),
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests, please try again later.' }
  })
);
app.use(hpp());
app.use(compression());

const requestBodyLimit = process.env.REQUEST_BODY_LIMIT || '50mb';

app.use(
  express.json({
    limit: requestBodyLimit,
    verify: (req, res, buf) => {
      req.rawBody = buf;
    }
  })
);
app.use(express.urlencoded({ extended: true, limit: requestBodyLimit }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});
app.get('/ready', async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: 'ready', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin/payments', adminPaymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/academics', academicsRoutes);
app.use('/api/charts', chartsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/approvals', approvalsRoutes);
app.use('/api/reconciliation', reconciliationRoutes);
app.use('/api/systems', systemsRoutes);
app.use('/api/it', itRoutes);
app.use('/api/admissions', admissionsRoutes);
app.use('/api/committees', committeesRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/colleges', collegesRoutes);
app.use('/api/offices', officesRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;
