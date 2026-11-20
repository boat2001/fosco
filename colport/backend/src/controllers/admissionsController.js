const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const APPLICATION_FIELDS = [
  'firstName',
  'lastName',
  'middleName',
  'programmeCategory',
  'programme',
  'email',
  'phone',
  'gender',
  'residence',
  'digitalAddress',
  'parentName',
  'parentPhone',
  'paymentMethod',
  'paymentStatus',
  'paymentReference',
  'status'
];

const pickApplicationFields = (updates = {}) => {
  const payload = {};
  APPLICATION_FIELDS.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });
  return payload;
};

const normalize = (value) => String(value || '').trim();
const toLower = (value) => normalize(value).toLowerCase();

const inferDepartmentFromProgramme = ({ programme, collegeSettings }) => {
  const map = collegeSettings?.programmeDepartmentMap || {};
  const normalizedProgramme = toLower(programme);
  if (!normalizedProgramme) return 'Education';
  const configured = Object.entries(map).find(([program]) =>
    normalizedProgramme.includes(String(program).toLowerCase())
  );
  if (configured) return configured[1];
  if (normalizedProgramme.includes('math'))                               return 'Maths & ICT';
  if (normalizedProgramme.includes('ict') || normalizedProgramme.includes('computer')) return 'Maths & ICT';
  if (normalizedProgramme.includes('science'))                            return 'Science';
  if (normalizedProgramme.includes('language') || normalizedProgramme.includes('english') || normalizedProgramme.includes('french')) return 'Languages';
  if (normalizedProgramme.includes('social') || normalizedProgramme.includes('history') || normalizedProgramme.includes('geography')) return 'Social Sciences';
  if (normalizedProgramme.includes('art') || normalizedProgramme.includes('music') || normalizedProgramme.includes('creative')) return 'Creative Arts';
  if (normalizedProgramme.includes('vocational') || normalizedProgramme.includes('catering') || normalizedProgramme.includes('woodwork')) return 'Vocational';
  return 'Education';
};

const selectHallByFifo = async ({ collegeId, gender, collegeSettings }) => {
  const maleHalls = Array.isArray(collegeSettings?.maleHalls)
    ? collegeSettings.maleHalls
    : ['Aboabo', 'Obiri'];
  const femaleHalls = Array.isArray(collegeSettings?.femaleHalls)
    ? collegeSettings.femaleHalls
    : ['Essah', 'Quayson'];
  const preferred = toLower(gender).startsWith('f') ? femaleHalls : maleHalls;

  const counts = await prisma.student.groupBy({
    by: ['hall'],
    where: { collegeId, hall: { in: preferred } },
    _count: { hall: true }
  });
  const countMap = new Map(counts.map((item) => [item.hall, item._count.hall]));
  const sorted = preferred
    .map((hall) => ({ hall, count: countMap.get(hall) || 0 }))
    .sort((a, b) => a.count - b.count);
  return sorted[0]?.hall || preferred[0] || 'General Hall';
};

const buildInitialStudentPasswordHash = async () => {
  const raw = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  return bcrypt.hash(raw, 10);
};

const resolveSettingUrl = (settings, keys = [], fallback = '') => {
  if (!settings || typeof settings !== 'object') return fallback;
  for (const key of keys) {
    const value = settings[key];
    if (value && typeof value === 'string' && value.trim()) return value.trim();
  }
  return fallback;
};

const notifyAccountsForAdmission = async ({ collegeId, message, metadata }) => {
  const admins = await prisma.admin.findMany({
    where: {
      collegeId,
      OR: [
        { activeRole: { in: ['accounts_office', 'finance_office', 'principal', 'vice_principal'] } },
        { mainRole: { in: ['accounts_office', 'finance_office', 'principal', 'vice_principal'] } }
      ]
    },
    select: { id: true }
  });
  if (!admins.length) return;
  await prisma.notification.createMany({
    data: admins.map((admin) => ({
      collegeId,
      userId: admin.id,
      title: 'Admission payment update',
      message,
      type: 'admissions',
      metadata
    }))
  });
};

const finalizeAdmission = async ({ req, application, force = false }) => {
  if (!application) return { skipped: true, reason: 'missing_application' };
  const college = await prisma.college.findUnique({
    where: { code: application.collegeId },
    select: { code: true, settings: true }
  });
  if (!college) return { skipped: true, reason: 'college_not_found' };

  const paid = ['confirmed', 'paid', 'success', 'completed'].includes(
    toLower(application.paymentStatus)
  );
  if (!force && !paid) {
    return { skipped: true, reason: 'payment_not_confirmed' };
  }

  let student = await prisma.student.findFirst({
    where: { collegeId: college.code, applicationNumber: application.applicationNumber }
  });

  // Already finalized: bail out before touching the student record so repeat calls
  // (e.g. the onboarding status page re-checking on every load) don't re-run hall
  // assignment or clobber settings.passwordSetupRequired back to true.
  if (student && student.status === 'active' && student.admissionStatus === 'admitted' && !force) {
    return { skipped: true, reason: 'already_finalized', student, application };
  }

  const department = inferDepartmentFromProgramme({
    programme: application.programme,
    collegeSettings: college.settings
  });
  const hall =
    student?.hall ||
    (await selectHallByFifo({
      collegeId: college.code,
      gender: application.gender,
      collegeSettings: college.settings
    }));
  const email =
    toLower(application.email) ||
    `${application.applicationNumber || 'applicant'}@pending.${college.code}.local`;

  const studentPayload = {
    collegeId: college.code,
    userType: 'student',
    email,
    firstName: application.firstName || '',
    lastName: application.lastName || '',
    phone: application.phone || null,
    gender: application.gender || null,
    program: application.programme || null,
    department,
    hall,
    admissionStatus: 'admitted',
    status: 'active'
  };

  if (!student) {
    const passwordHash = await buildInitialStudentPasswordHash();
    student = await prisma.student.create({
      data: {
        ...studentPayload,
        passwordHash,
        applicationNumber: application.applicationNumber || null,
        settings: {
          passwordSetupRequired: true,
          firstLoginCompleted: false,
          source: 'admissions_finalize'
        }
      }
    });
  } else {
    student = await prisma.student.update({
      where: { id: student.id },
      data: {
        ...studentPayload,
        passwordHash: student.passwordHash || (await buildInitialStudentPasswordHash()),
        settings: {
          ...(student.settings || {}),
          source: 'admissions_finalize'
        }
      }
    });
  }

  const updatedApplication = await prisma.admissionApplication.update({
    where: { id: application.id },
    data: {
      status: 'completed',
      paymentStatus: paid ? 'confirmed' : application.paymentStatus
    }
  });

  const startDate =
    college.settings?.nextAcademicStartDate || college.settings?.academicStartDate || 'To be announced';
  const continuingPortal =
    college.settings?.continuingPortalUrl || process.env.HOWFAR_CONTINUING_URL || '/';
  const appDownloadUrl =
    college.settings?.howfarAppDownloadUrl || process.env.HOWFAR_APP_DOWNLOAD_URL || '';

  await prisma.notification.create({
    data: {
      collegeId: college.code,
      userId: student.id,
      title: 'Admission completed',
      message: `You have been assigned to ${hall}, ${department}. Start date: ${startDate}.`,
      type: 'admissions',
      metadata: {
        applicationId: updatedApplication.id,
        applicationNumber: updatedApplication.applicationNumber,
        hall,
        department,
        startDate,
        continuingPortal,
        appDownloadUrl
      }
    }
  });

  await trackEvent(req, {
    module: 'admissions',
    action: 'admission_finalized',
    entity: 'admission_application',
    entityId: application.id,
    status: 'success',
    metadata: { studentId: student.id, hall, department }
  });

  return { success: true, student, application: updatedApplication, hall, department };
};

const getAdmissionSecret = () =>
  process.env.ADMISSION_LINK_SECRET || process.env.JWT_ACCESS_SECRET;

const signAdmissionAccessToken = (payload) => {
  const secret = getAdmissionSecret();
  if (!secret) throw new Error('Admission secret not configured');
  return jwt.sign({ ...payload, purpose: 'admissions_access' }, secret, { expiresIn: '7d' });
};

const verifyAdmissionAccessToken = (token) => {
  const secret = getAdmissionSecret();
  if (!secret) throw new Error('Admission secret not configured');
  const payload = jwt.verify(token, secret);
  if (payload.purpose !== 'admissions_access') {
    throw new Error('Invalid admission token purpose');
  }
  return payload;
};

const readAdmissionToken = (req) =>
  req.body?.admissionToken ||
  req.query?.admissionToken ||
  req.header('X-Admission-Token') ||
  req.header('x-admission-token');

const assertPublicAdmissionAccess = ({ req, existing, email, applicationNumber, collegeId }) => {
  if (req.user) return null;
  const token = readAdmissionToken(req);
  if (token) {
    try {
      const payload = verifyAdmissionAccessToken(token);
      if (payload.collegeId !== collegeId) {
        return { status: 403, message: 'Admission token college mismatch' };
      }
      if (applicationNumber && payload.applicationNumber !== applicationNumber) {
        return { status: 403, message: 'Admission token application mismatch' };
      }
      return null;
    } catch (error) {
      return { status: 401, message: 'Invalid admission token' };
    }
  }

  if (!email && !existing?.email) {
    return { status: 400, message: 'email or admissionToken is required for public admissions access' };
  }
  if (existing?.email && existing.email.toLowerCase() !== String(email).toLowerCase()) {
    return { status: 403, message: 'Email does not match application record' };
  }
  return null;
};

const listIntakes = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.admissionIntake.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });
  await trackEvent(req, {
    module: 'admissions',
    action: 'intakes_viewed',
    entity: 'admission_intake',
    status: 'success',
    metadata: { count: items.length }
  });
  return res.json(items);
};

const createAdmissionAccessLink = async (req, res) => {
  const collegeId = req.collegeId;
  const { applicationNumber, email } = req.body || {};
  if (!applicationNumber || !email) {
    return res.status(400).json({ message: 'applicationNumber and email are required' });
  }

  const token = signAdmissionAccessToken({
    collegeId,
    applicationNumber,
    email: String(email).toLowerCase()
  });
  const baseUrl = process.env.HOWFAR_ADMISSION_BASE_URL || process.env.APP_BASE_URL || '';
  const link = baseUrl
    ? `${baseUrl.replace(/\/$/, '')}/admission?admissionToken=${encodeURIComponent(token)}`
    : `/admission?admissionToken=${encodeURIComponent(token)}`;

  await trackEvent(req, {
    module: 'admissions',
    action: 'access_link_created',
    entity: 'admission_application',
    status: 'success',
    metadata: { applicationNumber }
  });

  return res.json({ token, link, expiresInDays: 7 });
};

const validateAdmissionAccess = async (req, res) => {
  const token = readAdmissionToken(req);
  if (!token) return res.status(400).json({ message: 'admissionToken is required' });
  try {
    const payload = verifyAdmissionAccessToken(token);
    return res.json({ valid: true, payload });
  } catch (error) {
    return res.status(401).json({ valid: false, message: 'Invalid admission token' });
  }
};

const getApplicationOnboarding = async (req, res) => {
  const collegeId = req.collegeId;
  const { applicationNumber } = req.params;
  const application = await prisma.admissionApplication.findFirst({
    where: { collegeId, applicationNumber }
  });
  if (!application) return res.status(404).json({ message: 'Application not found' });

  const accessError = assertPublicAdmissionAccess({
    req,
    existing: application,
    email: req.query?.email || req.body?.email,
    applicationNumber: application.applicationNumber,
    collegeId
  });
  if (accessError) {
    return res.status(accessError.status).json({ message: accessError.message });
  }

  const finalizeResult = await finalizeAdmission({ req, application });
  const student =
    finalizeResult?.student ||
    (await prisma.student.findFirst({
      where: { collegeId, applicationNumber: application.applicationNumber }
    }));
  const college = await prisma.college.findUnique({
    where: { code: collegeId },
    select: { code: true, name: true, shortName: true, settings: true }
  });

  const settings = college?.settings || {};
  const department =
    student?.department ||
    inferDepartmentFromProgramme({
      programme: application.programme,
      collegeSettings: settings
    });
  const hall = student?.hall || settings.defaultHall || 'Hall allocation pending';
  const reportDate = settings.nextAcademicStartDate || settings.academicStartDate || 'To be announced';
  const prospectusUrl = resolveSettingUrl(settings, ['prospectusUrl', 'admissionProspectusUrl'], '');
  const uccPortalUrl = resolveSettingUrl(settings, ['uccPortalUrl'], 'https://portal.ucc.edu.gh');
  const howfarPortalUrl = resolveSettingUrl(
    settings,
    ['continuingPortalUrl', 'howfarWebUrl'],
    process.env.HOWFAR_CONTINUING_URL || '/'
  );
  const androidUrl = resolveSettingUrl(
    settings,
    ['howfarAndroidUrl', 'howfarAppDownloadUrl'],
    process.env.HOWFAR_APP_ANDROID_URL || process.env.HOWFAR_APP_DOWNLOAD_URL || ''
  );
  const iosUrl = resolveSettingUrl(
    settings,
    ['howfarIosUrl', 'howfarAppDownloadUrl'],
    process.env.HOWFAR_APP_IOS_URL || process.env.HOWFAR_APP_DOWNLOAD_URL || ''
  );

  const paymentConfirmed = ['confirmed', 'paid', 'success', 'completed'].includes(
    toLower(application.paymentStatus)
  );
  const activationReason = finalizeResult?.reason || null;
  const isActive = Boolean(student?.id) && student?.status === 'active';

  return res.json({
    applicationNumber: application.applicationNumber,
    college: {
      code: college?.code || collegeId,
      name: college?.name || collegeId,
      shortName: college?.shortName || null
    },
    student: student
      ? {
          id: student.id,
          firstName: student.firstName || application.firstName || '',
          lastName: student.lastName || application.lastName || '',
          email: student.email || application.email || '',
          status: student.status
        }
      : null,
    activation: {
      isActive,
      paymentConfirmed,
      reason: activationReason
    },
    reportDate,
    prospectusUrl,
    department,
    hall,
    portals: {
      ucc: uccPortalUrl,
      howfar: howfarPortalUrl
    },
    accessLinks: {
      web: howfarPortalUrl,
      android: androidUrl,
      ios: iosUrl
    }
  });
};

const createOrUpdateApplication = async (req, res) => {
  const collegeId = req.collegeId;
  const {
    applicationNumber,
    firstName,
    lastName,
    middleName,
    programmeCategory,
    programme,
    email,
    phone,
    gender,
    residence,
    digitalAddress,
    parentName,
    parentPhone,
    paymentMethod,
    paymentStatus,
    paymentReference,
    status
  } = req.body;

  if (!applicationNumber) {
    return res.status(400).json({ message: 'applicationNumber is required' });
  }
  const payload = pickApplicationFields({
    firstName,
    lastName,
    middleName,
    programmeCategory,
    programme,
    email,
    phone,
    gender,
    residence,
    digitalAddress,
    parentName,
    parentPhone,
    paymentMethod,
    paymentStatus,
    paymentReference,
    status
  });

  const existing = await prisma.admissionApplication.findFirst({
    where: { collegeId, applicationNumber }
  });
  const accessError = assertPublicAdmissionAccess({
    req,
    existing,
    email,
    applicationNumber,
    collegeId
  });
  if (accessError) {
    return res.status(accessError.status).json({ message: accessError.message });
  }

  const application = await prisma.admissionApplication.upsert({
    where: {
      collegeId_applicationNumber: {
        collegeId,
        applicationNumber
      }
    },
    update: payload,
    create: { collegeId, applicationNumber, ...payload }
  });

  await trackEvent(req, {
    module: 'admissions',
    action: existing ? 'application_updated' : 'application_created',
    entity: 'admission_application',
    entityId: application.id,
    status: application.status,
    metadata: { applicationNumber }
  });

  const shouldFinalize =
    ['completed', 'ready', 'submitted'].includes(toLower(application.status)) ||
    ['confirmed', 'paid', 'success', 'completed'].includes(toLower(application.paymentStatus));
  if (shouldFinalize) {
    await finalizeAdmission({ req, application });
  }

  return res.status(201).json(application);
};

const getApplicationByNumber = async (req, res) => {
  const collegeId = req.collegeId;
  const { applicationNumber } = req.params;
  const application = await prisma.admissionApplication.findFirst({
    where: { collegeId, applicationNumber }
  });
  if (!application) return res.status(404).json({ message: 'Application not found' });

  const accessError = assertPublicAdmissionAccess({
    req,
    existing: application,
    email: req.query?.email || req.body?.email,
    applicationNumber: application.applicationNumber,
    collegeId
  });
  if (accessError) {
    return res.status(accessError.status).json({ message: accessError.message });
  }
  return res.json(application);
};

const updateApplication = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const existing = await prisma.admissionApplication.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Application not found' });
  const accessError = assertPublicAdmissionAccess({
    req,
    existing,
    email: req.body?.email,
    applicationNumber: existing.applicationNumber,
    collegeId
  });
  if (accessError) {
    return res.status(accessError.status).json({ message: accessError.message });
  }
  const payload = pickApplicationFields(req.body || {});
  const application = await prisma.admissionApplication.update({
    where: { id },
    data: payload
  });
  await trackEvent(req, {
    module: 'admissions',
    action: 'application_updated',
    entity: 'admission_application',
    entityId: application.id,
    status: application.status
  });
  if (toLower(application.paymentStatus) === 'submitted') {
    await notifyAccountsForAdmission({
      collegeId,
      message: `Bank payment submitted for ${application.applicationNumber}`,
      metadata: { applicationId: application.id, applicationNumber: application.applicationNumber }
    });
  }
  const shouldFinalize =
    ['completed', 'ready', 'submitted'].includes(toLower(application.status)) ||
    ['confirmed', 'paid', 'success', 'completed'].includes(toLower(application.paymentStatus));
  if (shouldFinalize) {
    await finalizeAdmission({ req, application });
  }
  return res.json(application);
};

const finalizeApplication = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const application = await prisma.admissionApplication.findFirst({ where: { id, collegeId } });
  if (!application) return res.status(404).json({ message: 'Application not found' });
  const result = await finalizeAdmission({ req, application, force: true });
  if (result.skipped) {
    return res.status(400).json({ message: `Cannot finalize admission: ${result.reason}` });
  }
  return res.json(result);
};

const addDocument = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const { name, url, email } = req.body || {};
  if (!name) return res.status(400).json({ message: 'Document name is required' });

  const application = await prisma.admissionApplication.findFirst({ where: { id, collegeId } });
  if (!application) return res.status(404).json({ message: 'Application not found' });
  const accessError = assertPublicAdmissionAccess({
    req,
    existing: application,
    email,
    applicationNumber: application.applicationNumber,
    collegeId
  });
  if (accessError) {
    return res.status(accessError.status).json({ message: accessError.message });
  }

  const documents = Array.isArray(application.documents) ? application.documents : [];
  const updated = await prisma.admissionApplication.update({
    where: { id },
    data: {
      documents: [...documents, { name, url, uploadedAt: new Date().toISOString() }]
    }
  });
  await trackEvent(req, {
    module: 'admissions',
    action: 'document_uploaded',
    entity: 'admission_application',
    entityId: updated.id,
    status: updated.status,
    metadata: { name }
  });
  await notifyAccountsForAdmission({
    collegeId,
    message: `Payment proof uploaded for ${application.applicationNumber}`,
    metadata: { applicationId: application.id, applicationNumber: application.applicationNumber, document: name }
  });
  return res.json(updated);
};

module.exports = {
  listIntakes,
  createAdmissionAccessLink,
  validateAdmissionAccess,
  getApplicationOnboarding,
  createOrUpdateApplication,
  getApplicationByNumber,
  updateApplication,
  finalizeApplication,
  addDocument,
  // exported for unit testing of core admissions business logic
  assertPublicAdmissionAccess,
  selectHallByFifo,
  inferDepartmentFromProgramme
};
