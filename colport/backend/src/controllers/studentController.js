const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');
const { normalizeFeeAccount } = require('../utils/feeStatus');
const { ensureCurrentInvoice, formatInvoice } = require('../services/paymentEngine');

const mapPaymentStateToLegacy = (paymentState) => {
  if (paymentState === 'PAID') return 'Fully Paid';
  if (paymentState === 'PARTIALLY_PAID') return 'Paying';
  return 'Not Paid';
};

const overview = async (req, res) => {
  const collegeId = req.collegeId;
  const studentId = req.user?.id;
  const invoice = studentId
    ? await ensureCurrentInvoice({ collegeId, studentId, createIfMissing: true })
    : null;
  const normalizedInvoice = invoice ? formatInvoice(invoice) : null;
  const feeAccount = studentId
    ? await prisma.feeAccount.findFirst({ where: { collegeId, studentId } })
    : null;
  const normalizedFeeAccount = feeAccount ? normalizeFeeAccount(feeAccount) : null;
  const announcements = await prisma.announcement.count({
    where: { collegeId, status: 'published' }
  });
  const upcoming = await prisma.chatThread.count({ where: { collegeId } });

  await trackEvent(req, {
    module: 'students',
    action: 'overview_viewed',
    entity: 'student_overview',
    status: 'success'
  });

  return res.json({
    feeStatus:
      mapPaymentStateToLegacy(normalizedInvoice?.paymentState) ||
      normalizedFeeAccount?.status ||
      'Not Paid',
    balance: normalizedInvoice?.outstanding || normalizedFeeAccount?.balance || 0,
    announcements,
    upcoming
  });
};

const listStudents = async (req, res) => {
  const collegeId = req.collegeId;
  const students = await prisma.student.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  const payload = students.map((student) => ({
    id: student.id,
    name: `${student.firstName || ''} ${student.lastName || ''}`.trim(),
    indexNo: student.indexNo || student.studentId || '',
    level: student.level || student.year || '',
    year: student.year || student.level || '',
    gender: student.gender || '',
    hall: student.hall || '',
    programme: student.programme || student.program || '',
    department: student.department || '',
    cohortYear: student.cohortYear || '',
    status: student.status || 'Active'
  }));
  await trackEvent(req, {
    module: 'students',
    action: 'list_viewed',
    entity: 'student',
    status: 'success',
    metadata: { count: payload.length }
  });
  return res.json(payload);
};

const updateStudent = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = ['indexNo', 'studentId', 'status', 'level', 'year', 'programme', 'program'];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  const existing = await prisma.student.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Student not found' });
  const student = await prisma.student.update({ where: { id }, data: payload });
  await trackEvent(req, {
    module: 'students',
    action: 'student_updated',
    entity: 'student',
    entityId: student.id,
    status: student.status,
    metadata: payload
  });
  return res.json(student);
};

module.exports = { overview, listStudents, updateStudent };
