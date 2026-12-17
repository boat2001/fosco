const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { randomUUID } = require('crypto');
const { prisma } = require('../config/db');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  signPasswordSetupToken,
  verifyPasswordSetupToken
} = require('../utils/tokens');
const { getUserModel } = require('../utils/userModel');
const { trackEvent } = require('../utils/trackEvent');
const { sendOtpCode } = require('../services/otpDeliveryService');

const OTP_TTL_MINUTES = Number(process.env.OTP_CODE_TTL_MINUTES || 10);
const MAX_REFRESH_SESSIONS = Number(process.env.MAX_REFRESH_SESSIONS || 10);
const PASSWORD_FAILURE_OTP_THRESHOLD = Number(process.env.PASSWORD_FAILURE_OTP_THRESHOLD || 3);
const OTP_FALLBACK_WINDOW_MINUTES = Number(process.env.OTP_FALLBACK_WINDOW_MINUTES || 30);
const SINGLE_DEVICE_SESSION = process.env.SINGLE_DEVICE_SESSION === 'true';
const OTP_CHALLENGE_USER_PREFIX = 'otp_challenge:';
const OTP_PURPOSE_LOGIN = 'login';
const OTP_PURPOSE_PASSWORD_RESET = 'password_reset';

const hashValue = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const normalizeIdentifier = (value) => (typeof value === 'string' ? value.trim() : '');
const normalizeEmail = (value) => normalizeIdentifier(value).toLowerCase();
const normalizePhone = (value) => String(value || '').replace(/[^0-9+]/g, '');
const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'gmx.com',
  'mail.com',
  'yandex.com',
  'zoho.com'
]);
const INDEX_NUMBER_EXAMPLE = 'FSCE/PRI/21/0048';

const detectIdentifierType = (identifier) => {
  const normalized = normalizeIdentifier(identifier);
  const lower = normalized.toLowerCase();
  const phone = normalizePhone(normalized);
  const hasAt = lower.includes('@');
  const domain = hasAt ? lower.split('@')[1] : '';

  const isPhone = !hasAt && phone.length >= 10 && phone.length <= 15;
  const isApplicationNumber = !hasAt && /^[0-9]{5,12}$/.test(normalized.replace(/\s+/g, ''));
  const isIndexNumber = !hasAt && /^[A-Z0-9]{2,12}(?:\/[A-Z0-9]{1,12}){2,6}$/i.test(normalized);
  const isEmail = hasAt && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lower);
  const isPersonalEmail = isEmail && PERSONAL_EMAIL_DOMAINS.has(domain);
  const isInstitutionalEmail = isEmail && !isPersonalEmail;

  let type = 'unknown';
  if (isIndexNumber) type = 'index_number';
  else if (isApplicationNumber) type = 'application_number';
  else if (isInstitutionalEmail) type = 'institutional_email';
  else if (isPersonalEmail) type = 'personal_email';
  else if (isPhone) type = 'phone';
  else if (isEmail) type = 'email';

  return {
    raw: identifier,
    normalized,
    type,
    domain,
    isEmail,
    isPhone,
    isIndexNumber,
    isApplicationNumber,
    isInstitutionalEmail,
    isPersonalEmail
  };
};

const validateStudentIdentifierFormat = ({ identifier, identifierInfo }) => {
  const normalized = normalizeIdentifier(identifier);
  if (!normalized) return 'Identifier is required';

  const info = identifierInfo || detectIdentifierType(identifier);
  if (info.isIndexNumber || info.isApplicationNumber || info.isEmail || info.isPhone) return null;

  const compact = normalized.replace(/\s+/g, '');
  const hasSlash = compact.includes('/');
  const digitsOnly = /^[0-9]+$/.test(compact);
  const hasLetters = /[A-Za-z]/.test(compact);

  if (hasSlash) {
    return `Invalid index number format. Use pattern like ${INDEX_NUMBER_EXAMPLE}.`;
  }

  if (digitsOnly) {
    return 'Invalid application number format. It must be 5 to 12 digits.';
  }

  if (hasLetters) {
    return `Invalid index number format. Include slashes, e.g. ${INDEX_NUMBER_EXAMPLE}.`;
  }

  return `Invalid identifier format. Use a valid index number (e.g. ${INDEX_NUMBER_EXAMPLE}) or an application number (5 to 12 digits).`;
};

const maskEmail = (value) => {
  if (!value || !value.includes('@')) return value;
  const [name, domain] = value.split('@');
  if (!name) return `***@${domain}`;
  const lead = name.slice(0, 2);
  return `${lead}${'*'.repeat(Math.max(name.length - 2, 1))}@${domain}`;
};

const maskPhone = (value) => {
  const normalized = normalizePhone(value);
  if (normalized.length < 5) return normalized;
  return `${normalized.slice(0, 3)}${'*'.repeat(normalized.length - 5)}${normalized.slice(-2)}`;
};

const sanitizeUser = (user, userType) => {
  const normalizedUser = {
    ...user,
    id: user.id || user._id,
    userType: user.userType || userType
  };
  const resolvedType = normalizedUser.userType;

  if (resolvedType === 'student') {
    if (!normalizedUser.activeRole) normalizedUser.activeRole = 'student';
    if (!normalizedUser.mainRole) normalizedUser.mainRole = normalizedUser.activeRole;
    if (!Array.isArray(normalizedUser.roles) || normalizedUser.roles.length === 0) {
      normalizedUser.roles = [normalizedUser.activeRole];
    }
  } else if (resolvedType === 'admin') {
    if (!normalizedUser.activeRole && normalizedUser.mainRole) {
      normalizedUser.activeRole = normalizedUser.mainRole;
    }
    if (!normalizedUser.mainRole && normalizedUser.activeRole) {
      normalizedUser.mainRole = normalizedUser.activeRole;
    }
    if (!Array.isArray(normalizedUser.roles) || normalizedUser.roles.length === 0) {
      const derivedRole = normalizedUser.activeRole || normalizedUser.mainRole;
      normalizedUser.roles = derivedRole ? [derivedRole] : [];
    }
    // Lecturers teach from Adboard's Lectures section, alongside any office they hold.
    const staffType = String(normalizedUser.staffType || '').toLowerCase();
    if ((normalizedUser.isLecturer || staffType === 'lecturer' || staffType === 'dual') && !normalizedUser.roles.includes('lecturer')) {
      normalizedUser.roles = [...normalizedUser.roles, 'lecturer'];
    }
  }

  const { passwordHash, ...safeUser } = normalizedUser;
  return safeUser;
};

const mergeSettings = (originalSettings, patch) => ({
  ...(originalSettings && typeof originalSettings === 'object' ? originalSettings : {}),
  ...(patch || {})
});

const readAuthPreferences = (user) => {
  const settings = user?.settings || {};
  const auth = settings.auth || settings.loginPreferences || {};
  const defaultMethod = auth.defaultMethod === 'otp' ? 'otp' : 'password';
  const defaultOtpChannel = auth.defaultOtpChannel === 'email' ? 'email' : 'sms';
  return { defaultMethod, defaultOtpChannel };
};

const readAuthSecurity = (user) => {
  const settings = user?.settings || {};
  const auth = settings.auth || settings.loginPreferences || {};
  const authSecurity = settings.authSecurity || auth.security || {};

  const failedPasswordAttempts = Math.max(
    Number(authSecurity.failedPasswordAttempts || auth.failedPasswordAttempts || 0) || 0,
    0
  );
  const otpFallbackUntil = authSecurity.otpFallbackUntil || auth.otpFallbackUntil || null;

  return {
    failedPasswordAttempts,
    otpFallbackUntil,
    lastFailedPasswordAt: authSecurity.lastFailedPasswordAt || null,
    lastSuccessfulPasswordAt: authSecurity.lastSuccessfulPasswordAt || null
  };
};

const isOtpRecoveryAllowed = (security, now = Date.now()) => {
  if ((security?.failedPasswordAttempts || 0) < PASSWORD_FAILURE_OTP_THRESHOLD) {
    return false;
  }
  if (!security?.otpFallbackUntil) return true;
  const untilMs = new Date(security.otpFallbackUntil).getTime();
  return Number.isFinite(untilMs) && untilMs > now;
};

const getRemainingAttemptsBeforeOtp = (security, now = Date.now()) => {
  const failedAttempts = Number(security?.failedPasswordAttempts || 0);
  if (failedAttempts < PASSWORD_FAILURE_OTP_THRESHOLD) {
    return PASSWORD_FAILURE_OTP_THRESHOLD - failedAttempts;
  }

  if (!security?.otpFallbackUntil) return 0;

  const untilMs = new Date(security.otpFallbackUntil).getTime();
  if (Number.isFinite(untilMs) && untilMs > now) return 0;

  // Fallback window expired; one more failed password attempt re-opens OTP recovery.
  return 1;
};

const persistAuthSecurity = async ({ model, user, patch }) => {
  const latest = await model.findUnique({
    where: { id: user.id },
    select: { settings: true }
  });
  const settings = mergeSettings(latest?.settings || user?.settings, {});
  const currentAuth = settings.auth || settings.loginPreferences || {};
  const currentSecurity = settings.authSecurity || currentAuth.security || {};
  const nextSecurity = {
    ...currentSecurity,
    ...(patch || {})
  };

  const nextAuth = {
    ...currentAuth,
    security: nextSecurity,
    failedPasswordAttempts: Number(nextSecurity.failedPasswordAttempts || 0) || 0,
    otpFallbackUntil: nextSecurity.otpFallbackUntil || null
  };

  const nextSettings = mergeSettings(settings, {
    authSecurity: nextSecurity,
    auth: nextAuth,
    loginPreferences: nextAuth
  });

  await model.update({
    where: { id: user.id },
    data: { settings: nextSettings }
  });

  return nextSettings;
};

const registerPasswordFailure = async ({ model, user }) => {
  const current = readAuthSecurity(user);
  const nextAttempts = Number(current.failedPasswordAttempts || 0) + 1;
  const now = new Date();
  const unlockRecovery = nextAttempts >= PASSWORD_FAILURE_OTP_THRESHOLD;
  const otpFallbackUntil = unlockRecovery
    ? new Date(now.getTime() + OTP_FALLBACK_WINDOW_MINUTES * 60 * 1000).toISOString()
    : current.otpFallbackUntil || null;

  await persistAuthSecurity({
    model,
    user,
    patch: {
      failedPasswordAttempts: nextAttempts,
      otpFallbackUntil,
      lastFailedPasswordAt: now.toISOString()
    }
  });

  return {
    failedPasswordAttempts: nextAttempts,
    otpFallbackUntil,
    otpRecoveryAllowed: unlockRecovery
  };
};

const clearPasswordFailureState = async ({ model, user }) => {
  await persistAuthSecurity({
    model,
    user,
    patch: {
      failedPasswordAttempts: 0,
      otpFallbackUntil: null,
      lastSuccessfulPasswordAt: new Date().toISOString()
    }
  });
};

const persistAuthPreferences = async ({ model, user, method, channel }) => {
  const latest = await model.findUnique({
    where: { id: user.id },
    select: { settings: true }
  });
  const settings = mergeSettings(latest?.settings || user?.settings, {});
  const current = settings.auth || settings.loginPreferences || {};
  const nextAuth = {
    ...current,
    defaultMethod: method === 'password' ? 'password' : 'otp',
    defaultOtpChannel: channel === 'email' ? 'email' : 'sms',
    lastSuccessfulLoginAt: new Date().toISOString()
  };
  const nextSettings = mergeSettings(settings, {
    auth: nextAuth,
    loginPreferences: nextAuth
  });

  await model.update({
    where: { id: user.id },
    data: { settings: nextSettings }
  });
  return nextSettings;
};

const getCollegeHint = (req) =>
  normalizeIdentifier(req.header('X-College-Id') || req.body.collegeId || req.query.collegeId);

const getIdentifier = (req) => {
  const raw =
    req.body.identifier ||
    req.body.email ||
    req.body.indexNo ||
    req.body.applicationNumber ||
    req.body.phone;
  return normalizeIdentifier(raw);
};

const getOtpPurpose = (req) =>
  req?.body?.purpose === OTP_PURPOSE_PASSWORD_RESET ? OTP_PURPOSE_PASSWORD_RESET : OTP_PURPOSE_LOGIN;

const findCollegeByCode = async (code) => {
  if (!code || !prisma?.college?.findUnique) return null;
  return prisma.college.findUnique({ where: { code } });
};

const extractDomains = (college) => {
  const domains = new Set();
  const contactEmail = college?.contactEmail;
  if (contactEmail && contactEmail.includes('@')) {
    domains.add(contactEmail.split('@')[1].toLowerCase());
  }
  const configured = college?.settings?.emailDomains;
  if (Array.isArray(configured)) {
    configured.forEach((item) => {
      if (item) domains.add(String(item).toLowerCase());
    });
  }
  return Array.from(domains);
};

const findCollegeByEmailDomain = async (email) => {
  const normalized = normalizeEmail(email);
  if (!normalized.includes('@')) return null;
  const domain = normalized.split('@')[1];
  if (!domain) return null;

  const colleges = await prisma.college.findMany({
    select: { code: true, contactEmail: true, settings: true }
  });

  for (const college of colleges) {
    const domains = extractDomains(college);
    if (domains.includes(domain)) return college;
  }
  return null;
};

const findCollegeByIndexPrefix = async (identifier) => {
  const prefix = normalizeIdentifier(identifier).split('/')[0]?.toUpperCase();
  if (!prefix) return null;
  const colleges = await prisma.college.findMany({
    select: { code: true, settings: true }
  });
  return (
    colleges.find((college) => {
      const prefixes = college?.settings?.indexPrefixes;
      if (!Array.isArray(prefixes)) return false;
      return prefixes.map((item) => String(item).toUpperCase()).includes(prefix);
    }) || null
  );
};

const findCollegeByApplicationNumber = async (identifier) => {
  const value = normalizeIdentifier(identifier);
  if (!value) return null;

  const [studentMatches, admissionMatches] = await Promise.all([
    prisma.student.findMany({
      where: { applicationNumber: value },
      select: { collegeId: true },
      distinct: ['collegeId'],
      take: 5
    }),
    prisma.admissionApplication.findMany({
      where: { applicationNumber: value },
      select: { collegeId: true },
      distinct: ['collegeId'],
      take: 5
    })
  ]);

  const uniqueCodes = Array.from(
    new Set([...studentMatches, ...admissionMatches].map((item) => item.collegeId).filter(Boolean))
  );

  if (uniqueCodes.length !== 1) return null;
  return findCollegeByCode(uniqueCodes[0]);
};

const findCollegeByStudentIdentifier = async (identifier) => {
  const normalized = normalizeIdentifier(identifier);
  const matches = await prisma.student.findMany({
    where: {
      OR: [
        { indexNo: { equals: normalized, mode: 'insensitive' } },
        { studentId: { equals: normalized, mode: 'insensitive' } }
      ]
    },
    select: { collegeId: true },
    distinct: ['collegeId'],
    take: 5
  });
  const uniqueCodes = Array.from(new Set(matches.map((item) => item.collegeId).filter(Boolean)));
  if (uniqueCodes.length !== 1) return null;
  return findCollegeByCode(uniqueCodes[0]);
};

const findCollegeByAdminIdentifier = async (identifier) => {
  const normalized = normalizeIdentifier(identifier);
  const isEmail = normalized.includes('@');
  let uniqueCodes = [];

  if (isEmail && prisma?.admin?.findMany) {
    const email = normalizeEmail(normalized);
    const matches = await prisma.admin.findMany({
      where: {
        OR: [
          { email: { equals: email, mode: 'insensitive' } },
          { settings: { path: ['personalEmail'], equals: email } },
          { settings: { path: ['institutionalEmail'], equals: email } },
          { settings: { path: ['recoveryEmail'], equals: email } }
        ]
      },
      select: { collegeId: true },
      distinct: ['collegeId'],
      take: 5
    });
    uniqueCodes = Array.from(new Set(matches.map((item) => item.collegeId).filter(Boolean)));
  }

  if (!isEmail && prisma?.admin?.findMany) {
    const phone = normalizePhone(normalized);
    const matches = await prisma.admin.findMany({
      where: {
        OR: [
          { phone: { equals: phone } },
          { settings: { path: ['personalPhone'], equals: phone } },
          { settings: { path: ['recoveryPhone'], equals: phone } }
        ]
      },
      select: { collegeId: true },
      distinct: ['collegeId'],
      take: 5
    });
    uniqueCodes = Array.from(new Set(matches.map((item) => item.collegeId).filter(Boolean)));
  }

  if (uniqueCodes.length === 0) {
    const admins = await prisma.admin.findMany({
      select: { collegeId: true, email: true, phone: true, settings: true }
    });
    const matches = admins.filter((admin) => {
      const settings = admin.settings || {};
      if (isEmail) {
        const email = normalizeEmail(normalized);
        return (
          normalizeEmail(admin.email) === email ||
          normalizeEmail(settings.personalEmail) === email ||
          normalizeEmail(settings.institutionalEmail) === email ||
          normalizeEmail(settings.recoveryEmail) === email
        );
      }
      const phone = normalizePhone(normalized);
      return (
        normalizePhone(admin.phone) === phone ||
        normalizePhone(settings.personalPhone) === phone ||
        normalizePhone(settings.recoveryPhone) === phone
      );
    });
    uniqueCodes = Array.from(new Set(matches.map((item) => item.collegeId).filter(Boolean)));
  }

  if (uniqueCodes.length !== 1) return null;
  return findCollegeByCode(uniqueCodes[0]);
};

const resolveCollegeFromIdentifier = async ({ identifier, userType, collegeHint, identifierInfo }) => {
  const info = identifierInfo || detectIdentifierType(identifier);
  if (collegeHint) {
    const college = await findCollegeByCode(collegeHint);
    if (college) return college;
  }

  if (info.isEmail) {
    const byDomain = await findCollegeByEmailDomain(identifier);
    if (byDomain) return byDomain;
  }

  if (userType === 'student') {
    if (info.isIndexNumber) {
      const byIdentifier = await findCollegeByStudentIdentifier(identifier);
      if (byIdentifier) return byIdentifier;
      const byPrefix = await findCollegeByIndexPrefix(identifier);
      if (byPrefix) return byPrefix;
    }
    if (info.isApplicationNumber) {
      const byApplication = await findCollegeByApplicationNumber(identifier);
      if (byApplication) return byApplication;
    }
    if (!info.isApplicationNumber && !info.isIndexNumber) {
      const byIdentifier = await findCollegeByStudentIdentifier(identifier);
      if (byIdentifier) return byIdentifier;
      const byApplication = await findCollegeByApplicationNumber(identifier);
      if (byApplication) return byApplication;
    }
  }

  if (userType === 'admin') {
    const byAdmin = await findCollegeByAdminIdentifier(identifier);
    if (byAdmin) return byAdmin;
  }

  return null;
};

const identifyAdminFromRecord = (admin, identifier) => {
  const normalized = normalizeIdentifier(identifier);
  const normalizedEmail = normalizeEmail(identifier);
  const normalizedPhone = normalizePhone(identifier);
  const settings = admin?.settings || {};

  const candidates = [
    normalizeEmail(admin.email),
    normalizeEmail(settings.personalEmail),
    normalizeEmail(settings.institutionalEmail),
    normalizeEmail(settings.recoveryEmail)
  ].filter(Boolean);

  if (identifier.includes('@') && candidates.includes(normalizedEmail)) return true;

  const phoneCandidates = [
    normalizePhone(admin.phone),
    normalizePhone(settings.personalPhone),
    normalizePhone(settings.recoveryPhone)
  ].filter(Boolean);

  if (!identifier.includes('@') && phoneCandidates.includes(normalizedPhone)) return true;

  return !identifier.includes('@') && normalized && candidates.includes(normalizeEmail(normalized));
};

const findAdminByIdentifier = async ({ collegeId, identifier, identifierInfo }) => {
  const info = identifierInfo || detectIdentifierType(identifier);
  const normalized = normalizeIdentifier(identifier);
  const normalizedEmail = normalizeEmail(identifier);
  const normalizedPhone = normalizePhone(identifier);

  if (info.isEmail && prisma?.admin?.findFirst) {
    const direct = await prisma.admin.findFirst({
      where: {
        collegeId,
        OR: [
          { email: { equals: normalizedEmail, mode: 'insensitive' } },
          { settings: { path: ['personalEmail'], equals: normalizedEmail } },
          { settings: { path: ['institutionalEmail'], equals: normalizedEmail } },
          { settings: { path: ['recoveryEmail'], equals: normalizedEmail } }
        ]
      }
    });
    if (direct) return direct;
  }

  if (info.isPhone && normalizedPhone && prisma?.admin?.findFirst) {
    const direct = await prisma.admin.findFirst({
      where: {
        collegeId,
        OR: [
          { phone: { equals: normalizedPhone } },
          { settings: { path: ['personalPhone'], equals: normalizedPhone } },
          { settings: { path: ['recoveryPhone'], equals: normalizedPhone } }
        ]
      }
    });
    if (direct) return direct;
  }

  if (info.isEmail || info.isPhone) {
    const admins = await prisma.admin.findMany({ where: { collegeId } });
    return admins.find((admin) => identifyAdminFromRecord(admin, identifier)) || null;
  }

  const admins = await prisma.admin.findMany({ where: { collegeId } });
  return (
    admins.find((admin) => identifyAdminFromRecord(admin, identifier)) ||
    admins.find((admin) => identifyAdminFromRecord(admin, normalized)) ||
    null
  );
};

const findStudentByIdentifier = async ({ collegeId, identifier, identifierInfo }) => {
  const info = identifierInfo || detectIdentifierType(identifier);
  const normalized = normalizeIdentifier(identifier);
  const normalizedEmail = normalizeEmail(identifier);

  if (info.isEmail) {
    const byEmail = await prisma.student.findFirst({
      where: {
        collegeId,
        OR: [
          { email: { equals: normalizedEmail, mode: 'insensitive' } },
          { settings: { path: ['personalEmail'], equals: normalizedEmail } }
        ]
      }
    });
    if (byEmail) return byEmail;
  }

  const directConditions = [];
  if (info.isIndexNumber || info.type === 'unknown' || info.type === 'phone') {
    directConditions.push({ indexNo: { equals: normalized, mode: 'insensitive' } });
    directConditions.push({ studentId: { equals: normalized, mode: 'insensitive' } });
  }
  if (info.isApplicationNumber || info.type === 'unknown') {
    directConditions.push({ applicationNumber: { equals: normalized, mode: 'insensitive' } });
  }

  if (directConditions.length) {
    const direct = await prisma.student.findFirst({
      where: {
        collegeId,
        OR: directConditions
      }
    });
    if (direct) return direct;
  }

  if (!info.isPhone) return null;

  const students = await prisma.student.findMany({ where: { collegeId } });
  return students.find((student) => {
    const settings = student.settings || {};
    return (
      normalizePhone(settings.personalPhone) === normalizePhone(normalized) ||
      normalizePhone(student.phone) === normalizePhone(normalized)
    );
  }) || null;
};

const getModelAndUser = async ({ userType, collegeId, identifier, identifierInfo }) => {
  const model = getUserModel(userType);
  if (!model) return { model: null, user: null };

  const user =
    userType === 'admin'
      ? await findAdminByIdentifier({ collegeId, identifier, identifierInfo })
      : await findStudentByIdentifier({ collegeId, identifier, identifierInfo });

  return { model, user };
};

const upsertRefreshSession = async ({ model, user, refreshToken, req, sessionId }) => {
  const settings = mergeSettings(user.settings, {});
  const existing = Array.isArray(settings.sessions) ? settings.sessions : [];
  const tokenHash = hashValue(refreshToken);

  const nextSession = {
    id: sessionId || randomUUID(),
    tokenHash,
    createdAt: new Date().toISOString(),
    lastUsedAt: new Date().toISOString(),
    ip: req.ip,
    userAgent: req.header('User-Agent') || null
  };

  const sessions = SINGLE_DEVICE_SESSION
    ? [nextSession]
    : [nextSession, ...existing.filter((item) => item.tokenHash !== tokenHash)].slice(
        0,
        MAX_REFRESH_SESSIONS
      );

  const updatedSettings = mergeSettings(settings, { sessions });
  await model.update({
    where: { id: user.id },
    data: { settings: updatedSettings }
  });

  return updatedSettings;
};

const buildSession = async ({ user, userType, model, req }) => {
  const safeUser = sanitizeUser(user, userType);
  const sessionId = randomUUID();
  const payload = {
    id: safeUser.id,
    collegeId: safeUser.collegeId,
    roles: safeUser.roles,
    activeRole: safeUser.activeRole,
    userType: safeUser.userType,
    sessionId
  };

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await upsertRefreshSession({ model, user, refreshToken, req, sessionId });

  return { user: safeUser, accessToken, refreshToken };
};

/*
 * Checks an identifier and password. On success, `issue` decides what the caller
 * gets back: a full session for the apps' own sign-in screens, or a one-time
 * handoff code when the College website signs someone in on an app's behalf.
 */
const verifyPasswordLogin = async ({ req, res, userType, issue = buildSession }) => {
  const password = req.body.password;
  const identifier = getIdentifier(req);
  const identifierInfo = detectIdentifierType(identifier);
  const collegeHint = getCollegeHint(req);

  if (!identifier || !password) {
    return res.status(400).json({ message: 'Identifier and password are required' });
  }

  if (userType === 'student') {
    const formatError = validateStudentIdentifierFormat({ identifier, identifierInfo });
    if (formatError) {
      return res.status(400).json({ message: formatError });
    }
  }

  const college = await resolveCollegeFromIdentifier({
    identifier,
    userType,
    collegeHint,
    identifierInfo
  });

  if (!college) {
    return res.status(400).json({ message: 'Unable to resolve college from identifier. Provide collegeId.' });
  }

  const { model, user } = await getModelAndUser({
    userType,
    collegeId: college.code,
    identifier,
    identifierInfo
  });
  if (!model || !user) {
    await trackEvent(req, {
      module: 'auth',
      action: 'login',
      entity: userType,
      status: 'failed',
      metadata: { reason: 'invalid_credentials' }
    });
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const passwordSetupRequired = Boolean(user?.settings?.passwordSetupRequired);
  if (passwordSetupRequired) {
    return res.status(403).json({
      message: 'Password setup required. Verify OTP first to set a password.',
      requiresPasswordSetup: true
    });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const failureState = await registerPasswordFailure({ model, user });
    await trackEvent(req, {
      module: 'auth',
      action: 'login',
      entity: userType,
      entityId: user.id,
      status: 'failed',
      metadata: {
        reason: 'invalid_credentials',
        failedPasswordAttempts: failureState.failedPasswordAttempts,
        otpRecoveryAllowed: failureState.otpRecoveryAllowed
      }
    });

    if (failureState.otpRecoveryAllowed) {
      return res.status(401).json({
        message:
          'Invalid credentials. OTP recovery is now enabled. You can request OTP to continue.',
        otpRecoveryAllowed: true,
        failedPasswordAttempts: failureState.failedPasswordAttempts
      });
    }

    return res.status(401).json({ message: 'Invalid credentials' });
  }

  await clearPasswordFailureState({ model, user });
  const session = await issue({ user: { ...user, college }, userType, model, req });
  await persistAuthPreferences({
    model,
    user,
    method: 'password',
    channel: readAuthPreferences(user).defaultOtpChannel
  });
  await trackEvent(req, {
    module: 'auth',
    action: 'login',
    entity: userType,
    entityId: user.id,
    status: 'success'
  });

  return res.json(session);
};

const generateOtpCode = () => `${Math.floor(100000 + Math.random() * 900000)}`;

const resolveOtpTarget = ({ user, channel, userType }) => {
  const settings = user?.settings || {};
  const phone = settings.personalPhone || settings.recoveryPhone || user.phone;
  const email =
    userType === 'admin'
      ? settings.personalEmail || settings.recoveryEmail || settings.institutionalEmail || user.email
      : settings.personalEmail || user.email || settings.recoveryEmail;

  if (channel === 'sms') {
    if (phone) return { target: phone, masked: maskPhone(phone), channel: 'sms' };
    if (email) return { target: email, masked: maskEmail(email), channel: 'email' };
    return null;
  }

  if (channel === 'email') {
    if (email) return { target: email, masked: maskEmail(email), channel: 'email' };
    if (phone) return { target: phone, masked: maskPhone(phone), channel: 'sms' };
    return null;
  }

  if (phone) return { target: phone, masked: maskPhone(phone), channel: 'sms' };
  if (email) return { target: email, masked: maskEmail(email), channel: 'email' };
  return null;
};

const createOtpChallenge = async ({ req, user, userType, channel, identifier, purpose }) => {
  const code = generateOtpCode();
  const now = Date.now();
  const expiresAt = new Date(now + OTP_TTL_MINUTES * 60 * 1000).toISOString();
  const salted = `${code}:${process.env.OTP_SIGNING_SECRET || process.env.JWT_ACCESS_SECRET || 'otp'}`;
  const resolvedPurpose =
    purpose === OTP_PURPOSE_PASSWORD_RESET ? OTP_PURPOSE_PASSWORD_RESET : OTP_PURPOSE_LOGIN;

  const challenge = await prisma.notification.create({
    data: {
      collegeId: user.collegeId,
      // Keep OTP challenge records off the user's in-app notification stream.
      userId: `${OTP_CHALLENGE_USER_PREFIX}${user.id}`,
      title: resolvedPurpose === OTP_PURPOSE_PASSWORD_RESET ? 'Password reset OTP' : 'Login OTP',
      message:
        resolvedPurpose === OTP_PURPOSE_PASSWORD_RESET
          ? 'One-time code generated for password reset.'
          : 'One-time verification code generated.',
      type: 'auth_otp',
      metadata: {
        purpose: resolvedPurpose,
        targetUserId: user.id,
        identifier,
        userType,
        channel,
        codeHash: hashValue(salted),
        attempts: 0,
        consumed: false,
        expiresAt
      }
    }
  });

  return { challenge, code, expiresAt };
};

const requestOtp = async ({ req, res, userType }) => {
  const identifier = getIdentifier(req);
  const identifierInfo = detectIdentifierType(identifier);
  const collegeHint = getCollegeHint(req);
  const otpPurpose = getOtpPurpose(req);
  const explicitChannel =
    req.body.channel === 'sms' || req.body.channel === 'email' ? req.body.channel : null;

  if (!identifier) {
    return res.status(400).json({ message: 'Identifier is required' });
  }

  if (userType === 'student') {
    const formatError = validateStudentIdentifierFormat({ identifier, identifierInfo });
    if (formatError) {
      return res.status(400).json({ message: formatError });
    }
  }

  const college = await resolveCollegeFromIdentifier({
    identifier,
    userType,
    collegeHint,
    identifierInfo
  });
  if (!college) {
    return res.status(400).json({ message: 'Unable to resolve college from identifier. Provide collegeId.' });
  }

  const { model, user } = await getModelAndUser({
    userType,
    collegeId: college.code,
    identifier,
    identifierInfo
  });
  if (!model || !user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const passwordSetupRequired = Boolean(user?.settings?.passwordSetupRequired);
  if (!passwordSetupRequired && otpPurpose !== OTP_PURPOSE_PASSWORD_RESET) {
    const security = readAuthSecurity(user);
    if (!isOtpRecoveryAllowed(security)) {
      const remainingAttempts = getRemainingAttemptsBeforeOtp(security);
      return res.status(403).json({
        message:
          remainingAttempts > 0
            ? `Password sign-in is required. OTP unlocks after ${PASSWORD_FAILURE_OTP_THRESHOLD} failed password attempts.`
            : 'OTP recovery window has expired. Enter password to continue.',
        requiresPassword: true,
        otpRecoveryAllowed: false,
        remainingPasswordAttemptsBeforeOtp: remainingAttempts
      });
    }
  }

  const authPrefs = readAuthPreferences(user);
  const preferredChannel = explicitChannel || authPrefs.defaultOtpChannel || 'sms';
  const targetInfo = resolveOtpTarget({ user, channel: preferredChannel, userType });
  if (!targetInfo?.target) {
    return res.status(400).json({ message: 'No phone/email destination found for OTP delivery' });
  }

  const { challenge, code, expiresAt } = await createOtpChallenge({
    req,
    user,
    userType,
    channel: targetInfo.channel,
    identifier,
    purpose: otpPurpose
  });

  let delivery;
  try {
    delivery = await sendOtpCode({
      channel: targetInfo.channel,
      destination: targetInfo.target,
      code,
      ttlMinutes: OTP_TTL_MINUTES
    });
  } catch (error) {
    await trackEvent(req, {
      module: 'auth',
      action: 'otp_requested',
      entity: userType,
      entityId: user.id,
      status: 'failed',
      metadata: {
        channel: targetInfo.channel,
        reason: 'delivery_failed',
        message: error?.message || 'OTP delivery failed'
      }
    });
    const message =
      process.env.NODE_ENV === 'production'
        ? 'Unable to deliver OTP right now. Please try again shortly.'
        : error?.message || 'Unable to deliver OTP right now';
    return res.status(error.status || 502).json({ message });
  }

  await prisma.notification.update({
    where: { id: challenge.id },
    data: {
      metadata: {
        ...(challenge.metadata || {}),
        delivery
      }
    }
  });

  await trackEvent(req, {
    module: 'auth',
    action: 'otp_requested',
    entity: userType,
    entityId: user.id,
    status: 'success',
    metadata: { channel: targetInfo.channel, purpose: otpPurpose }
  });

  return res.json({
    challengeId: challenge.id,
    identifierType: identifierInfo.type,
    channel: targetInfo.channel,
    destination: targetInfo.masked,
    expiresAt,
    purpose: otpPurpose,
    requiresPasswordSetup: Boolean(user?.settings?.passwordSetupRequired),
    deliveryMode: delivery?.mode || null,
    devOtpCode: process.env.NODE_ENV === 'production' ? undefined : code
  });
};

const verifyOtpChallenge = async ({ req, res, userType }) => {
  const { challengeId, otp } = req.body;
  if (!challengeId || !otp) {
    return res.status(400).json({ message: 'challengeId and otp are required' });
  }

  const challenge = await prisma.notification.findFirst({
    where: { id: challengeId, type: 'auth_otp' }
  });

  if (!challenge) {
    return res.status(404).json({ message: 'OTP challenge not found' });
  }

  const metadata = challenge.metadata || {};
  const challengePurpose =
    metadata.purpose === OTP_PURPOSE_PASSWORD_RESET ? OTP_PURPOSE_PASSWORD_RESET : OTP_PURPOSE_LOGIN;
  const targetUserId = metadata.targetUserId || challenge.userId;
  if (metadata.userType !== userType) {
    return res.status(403).json({ message: 'OTP challenge mismatch' });
  }
  if (metadata.consumed) {
    return res.status(400).json({ message: 'OTP challenge already used' });
  }
  if (new Date(metadata.expiresAt).getTime() < Date.now()) {
    return res.status(400).json({ message: 'OTP challenge expired' });
  }

  const otpHash = hashValue(
    `${otp}:${process.env.OTP_SIGNING_SECRET || process.env.JWT_ACCESS_SECRET || 'otp'}`
  );
  if (otpHash !== metadata.codeHash) {
    const attempts = Number(metadata.attempts || 0) + 1;
    await prisma.notification.update({
      where: { id: challenge.id },
      data: {
        metadata: {
          ...metadata,
          attempts,
          consumed: attempts >= 5
        }
      }
    });
    return res.status(401).json({ message: 'Invalid OTP' });
  }

  const model = getUserModel(userType);
  const user = await model.findUnique({ where: { id: targetUserId } });
  if (!user) return res.status(404).json({ message: 'User not found' });

  await prisma.notification.update({
    where: { id: challenge.id },
    data: {
      metadata: {
        ...metadata,
        consumed: true,
        verifiedAt: new Date().toISOString()
      }
    }
  });

  await trackEvent(req, {
    module: 'auth',
    action: 'otp_verified',
    entity: userType,
    entityId: user.id,
    status: 'success'
  });

  if (user?.settings?.passwordSetupRequired) {
    const setupToken = signPasswordSetupToken({
      id: user.id,
      collegeId: user.collegeId,
      userType,
      challengeId: challenge.id,
      purpose: OTP_PURPOSE_PASSWORD_RESET === challengePurpose ? OTP_PURPOSE_PASSWORD_RESET : 'password_setup'
    });

    return res.json({
      requiresPasswordSetup: true,
      purpose: challengePurpose,
      setupToken,
      user: sanitizeUser(user, userType)
    });
  }

  if (challengePurpose === OTP_PURPOSE_PASSWORD_RESET) {
    const setupToken = signPasswordSetupToken({
      id: user.id,
      collegeId: user.collegeId,
      userType,
      challengeId: challenge.id,
      purpose: OTP_PURPOSE_PASSWORD_RESET
    });

    return res.json({
      requiresPasswordSetup: true,
      purpose: challengePurpose,
      setupToken,
      user: sanitizeUser(user, userType)
    });
  }

  await clearPasswordFailureState({ model, user });
  const college = await findCollegeByCode(user.collegeId);
  const session = await buildSession({ user: { ...user, college }, userType, model, req });
  await persistAuthPreferences({
    model,
    user,
    method: 'password',
    channel: metadata.channel === 'email' ? 'email' : 'sms'
  });
  return res.json(session);
};

const setPasswordFromOtp = async ({ req, res, userType }) => {
  const { setupToken, newPassword } = req.body;
  if (!setupToken || !newPassword) {
    return res.status(400).json({ message: 'setupToken and newPassword are required' });
  }

  if (String(newPassword).length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  let payload;
  try {
    payload = verifyPasswordSetupToken(setupToken);
  } catch (error) {
    return res.status(401).json({ message: 'Invalid setup token' });
  }

  if (payload.userType !== userType) {
    return res.status(403).json({ message: 'Setup token user type mismatch' });
  }

  const model = getUserModel(userType);
  const user = await model.findUnique({ where: { id: payload.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const settings = mergeSettings(user.settings, {
    passwordSetupRequired: false,
    passwordSetAt: new Date().toISOString(),
    firstLoginCompleted: true
  });

  const updated = await model.update({
    where: { id: user.id },
    data: { passwordHash, settings }
  });

  await clearPasswordFailureState({ model, user: updated });
  const college = await findCollegeByCode(updated.collegeId);
  const session = await buildSession({ user: { ...updated, college }, userType, model, req });
  await persistAuthPreferences({
    model,
    user: updated,
    method: 'password',
    channel: 'sms'
  });

  await trackEvent(req, {
    module: 'auth',
    action: 'password_set',
    entity: userType,
    entityId: updated.id,
    status: 'success'
  });

  return res.json(session);
};

const loginAdmin = async (req, res) => verifyPasswordLogin({ req, res, userType: 'admin' });
const loginStudent = async (req, res) => verifyPasswordLogin({ req, res, userType: 'student' });

const requestAdminOtp = async (req, res) => requestOtp({ req, res, userType: 'admin' });
const verifyAdminOtp = async (req, res) => verifyOtpChallenge({ req, res, userType: 'admin' });
const setAdminPassword = async (req, res) => setPasswordFromOtp({ req, res, userType: 'admin' });

const requestStudentOtp = async (req, res) => requestOtp({ req, res, userType: 'student' });
const verifyStudentOtp = async (req, res) => verifyOtpChallenge({ req, res, userType: 'student' });
const setStudentPassword = async (req, res) => setPasswordFromOtp({ req, res, userType: 'student' });

const refresh = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token required' });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const model = getUserModel(payload.userType);
    if (!model) return res.status(401).json({ message: 'Invalid refresh token' });

    const user = await model.findUnique({ where: { id: payload.id } });
    if (!user) return res.status(401).json({ message: 'Invalid refresh token' });

    const settings = user.settings || {};
    const sessions = Array.isArray(settings.sessions) ? settings.sessions : [];
    const tokenHash = hashValue(refreshToken);
    const session = sessions.find((item) => item.tokenHash === tokenHash);
    if (!session) {
      return res.status(401).json({ message: 'Refresh token revoked' });
    }

    const nextSessions = sessions.map((item) =>
      item.tokenHash === tokenHash
        ? { ...item, lastUsedAt: new Date().toISOString(), ip: req.ip }
        : item
    );

    await model.update({
      where: { id: user.id },
      data: { settings: mergeSettings(settings, { sessions: nextSessions }) }
    });

    const accessToken = signAccessToken({
      id: payload.id,
      collegeId: payload.collegeId,
      roles: payload.roles,
      activeRole: payload.activeRole,
      userType: payload.userType,
      sessionId: session.id || payload.sessionId
    });
    return res.json({ accessToken });
  } catch (error) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new password required' });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const Model = getUserModel(req.user?.userType);
  if (!Model) {
    return res.status(400).json({ message: 'Invalid user type' });
  }

  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ message: 'Current password is incorrect' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await Model.update({
    where: { id: user.id },
    data: {
      passwordHash,
      settings: mergeSettings(user.settings, {
        passwordSetupRequired: false,
        passwordSetAt: new Date().toISOString()
      })
    }
  });

  await trackEvent(req, {
    module: 'auth',
    action: 'password_changed',
    entity: req.user?.userType,
    entityId: user.id,
    status: 'success'
  });

  return res.json({ success: true });
};

const switchRole = async (req, res) => {
  const { newRole } = req.body;
  if (!newRole) {
    return res.status(400).json({ message: 'newRole is required' });
  }
  if (req.user?.userType !== 'admin') {
    return res.status(403).json({ message: 'Role switching is restricted to admins' });
  }

  const Model = getUserModel(req.user?.userType);
  if (!Model) {
    return res.status(400).json({ message: 'Invalid user type' });
  }

  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const allowedRoles = new Set([...(user.roles || [])]);
  const staffType = user.staffType ? String(user.staffType).toLowerCase() : '';
  if (user.isLecturer || staffType === 'lecturer' || staffType === 'dual') {
    allowedRoles.add('lecturer');
  }

  if (!allowedRoles.has(newRole)) {
    return res.status(403).json({ message: 'Role not permitted' });
  }

  const updated = await Model.update({
    where: { id: user.id },
    data: { activeRole: newRole }
  });

  const college = updated.collegeId ? await findCollegeByCode(updated.collegeId) : null;
  const session = await buildSession({
    user: { ...updated, college },
    userType: req.user?.userType || 'admin',
    model: Model,
    req
  });

  await trackEvent(req, {
    module: 'auth',
    action: 'role_switched',
    entity: 'admin',
    entityId: user.id,
    status: 'success',
    metadata: { from: user.activeRole || null, to: newRole }
  });

  return res.json(session);
};

const logout = async (req, res) => {
  const refreshToken = req.body?.refreshToken;
  const Model = getUserModel(req.user?.userType);
  if (Model && req.user?.id) {
    const user = await Model.findUnique({ where: { id: req.user.id } });
    if (user) {
      const settings = user.settings || {};
      const sessions = Array.isArray(settings.sessions) ? settings.sessions : [];
      let nextSessions = sessions;

      if (refreshToken) {
        try {
          verifyRefreshToken(refreshToken);
          nextSessions = nextSessions.filter((item) => item.tokenHash !== hashValue(refreshToken));
        } catch (error) {
          // ignore invalid refresh tokens on logout
        }
      }

      if (req.user?.sessionId) {
        nextSessions = nextSessions.filter((item) => item.id !== req.user.sessionId);
      }

      if (nextSessions.length !== sessions.length) {
        await Model.update({
          where: { id: user.id },
          data: { settings: mergeSettings(settings, { sessions: nextSessions }) }
        });
      }
    }
  }

  await trackEvent(req, {
    module: 'auth',
    action: 'logout',
    entity: req.user?.userType,
    entityId: req.user?.id,
    status: 'success',
    collegeId: req.user?.collegeId
  });

  return res.json({ success: true });
};

/* Website sign-in handoff -----------------------------------------------------
 *
 * A college's own website can sign people in and send them on to Howfar
 * (students) or Adboard (staff and lecturers). Tokens never touch the website: it receives a
 * single-use code, valid for a minute, which the app exchanges for a session.
 */

const HANDOFF_TTL_SECONDS = Number(process.env.HANDOFF_TTL_SECONDS || 60);
const HANDOFF_USER_PREFIX = 'handoff_challenge:';
const HANDOFF_APPS = { student: 'howfar', admin: 'adboard' };
const PORTAL_AUDIENCES = { student: 'student', staff: 'admin' };
const HANDOFF_EXPIRED = 'This sign-in link has expired. Please sign in again.';

const createHandoff = async ({ user, userType, app = HANDOFF_APPS[userType] }) => {
  const secret = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + HANDOFF_TTL_SECONDS * 1000).toISOString();
  const record = await prisma.notification.create({
    data: {
      collegeId: user.collegeId,
      // Kept off the user's notification stream, like OTP challenges.
      userId: `${HANDOFF_USER_PREFIX}${user.id}`,
      title: 'Website sign-in',
      message: 'One-time handoff from the college website to an app.',
      type: 'auth_handoff',
      metadata: {
        targetUserId: user.id,
        userType,
        app,
        secretHash: hashValue(secret),
        expiresAt
      }
    }
  });

  return { handoffCode: `${record.id}.${secret}`, app, expiresAt };
};

const portalLogin = async (req, res) => {
  const userType = PORTAL_AUDIENCES[req.body?.audience];
  if (!userType) {
    return res.status(400).json({ message: 'Audience must be "student" or "staff".' });
  }
  const issue = (args) => createHandoff({ ...args, app: HANDOFF_APPS[userType] });
  return verifyPasswordLogin({ req, res, userType, issue });
};

const exchangeHandoff = async (req, res) => {
  const [id, secret] = String(req.body?.code || '').split('.');
  const app = String(req.body?.app || '');
  if (!id || !secret) {
    return res.status(400).json({ message: 'Handoff code required' });
  }

  const record = await prisma.notification.findUnique({ where: { id } });
  const meta = (record && record.metadata) || {};
  const expected = Buffer.from(String(meta.secretHash || ''), 'hex');
  const given = Buffer.from(hashValue(secret), 'hex');
  const matches =
    record?.type === 'auth_handoff' &&
    expected.length === given.length &&
    crypto.timingSafeEqual(expected, given);

  if (!matches || meta.app !== app || !(Date.parse(meta.expiresAt) > Date.now())) {
    return res.status(401).json({ message: HANDOFF_EXPIRED });
  }

  // Only the first redemption flips `read`; a replayed code finds nothing left to update.
  const claimed = await prisma.notification.updateMany({
    where: { id, type: 'auth_handoff', read: false },
    data: { read: true }
  });
  if (claimed.count !== 1) {
    return res.status(401).json({ message: HANDOFF_EXPIRED });
  }

  const model = getUserModel(meta.userType);
  const user = model ? await model.findUnique({ where: { id: meta.targetUserId } }) : null;
  if (!user) {
    return res.status(401).json({ message: HANDOFF_EXPIRED });
  }

  const college = await findCollegeByCode(user.collegeId);
  const session = await buildSession({ user: { ...user, college }, userType: meta.userType, model, req });
  await trackEvent(req, {
    module: 'auth',
    action: 'handoff',
    entity: meta.userType,
    entityId: user.id,
    status: 'success'
  });
  return res.json(session);
};

module.exports = {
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
};
