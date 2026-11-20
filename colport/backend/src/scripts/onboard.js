const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const { prisma, connectDb, closeAllConnections } = require('../config/db');

dotenv.config();

const toKey = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, '_');
const toString = (value) => (value === undefined || value === null ? '' : String(value).trim());
const toLower = (value) => toString(value).toLowerCase();

const parseArgs = (argv) => {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const raw = argv[i];
    if (!raw.startsWith('--')) continue;
    const key = raw.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }
    args[key] = next;
    i += 1;
  }
  return args;
};

const splitDelimitedLine = (line, delimiter) => {
  const out = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (char === delimiter && !inQuotes) {
      out.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  out.push(current);
  return out.map((item) => item.trim());
};

const parseDelimitedText = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const first = lines[0];
  const delimiter = first.includes('\t') ? '\t' : first.includes('|') ? '|' : ',';
  const headers = splitDelimitedLine(first, delimiter).map(toKey);

  return lines.slice(1).map((line) => {
    const cells = splitDelimitedLine(line, delimiter);
    const row = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] !== undefined ? cells[index] : '';
    });
    return row;
  });
};

const parseExcel = (fullPath) => {
  let xlsx;
  try {
    // Optional dependency: install with `npm i xlsx` in backend.
    xlsx = require('xlsx');
  } catch (error) {
    throw new Error('Excel import requires the `xlsx` package. Install it in backend first.');
  }
  const workbook = xlsx.readFile(fullPath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return xlsx.utils.sheet_to_json(sheet, { defval: '' });
};

const loadRecords = (filePath) => {
  const fullPath = path.resolve(filePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not found: ${fullPath}`);
  }
  const ext = path.extname(fullPath).toLowerCase();
  if (ext === '.json') {
    const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed.records)) return parsed.records;
    if (Array.isArray(parsed.items)) return parsed.items;
    throw new Error('JSON file must contain an array or a `records/items` array');
  }
  if (ext === '.csv' || ext === '.txt') {
    return parseDelimitedText(fs.readFileSync(fullPath, 'utf8'));
  }
  if (ext === '.xlsx' || ext === '.xls') {
    return parseExcel(fullPath);
  }
  throw new Error(`Unsupported file type: ${ext}`);
};

const pick = (row, keys) => {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return value;
  }
  return '';
};

const splitName = (row) => {
  const firstName = toString(pick(row, ['first_name', 'firstname', 'first']));
  const middleName = toString(pick(row, ['middle_name', 'middlename', 'middle']));
  const lastName = toString(pick(row, ['last_name', 'lastname', 'surname', 'last']));
  if (firstName || lastName) {
    return { firstName, middleName, lastName };
  }
  const fullName = toString(pick(row, ['full_name', 'fullname', 'name']));
  const chunks = fullName.split(/\s+/).filter(Boolean);
  if (!chunks.length) return { firstName: '', middleName: '', lastName: '' };
  if (chunks.length === 1) return { firstName: chunks[0], middleName: '', lastName: '' };
  if (chunks.length === 2) return { firstName: chunks[0], middleName: '', lastName: chunks[1] };
  return {
    firstName: chunks[0],
    middleName: chunks.slice(1, -1).join(' '),
    lastName: chunks[chunks.length - 1]
  };
};

const normalizeRoles = (value) => {
  if (!value) return [];
  const raw =
    Array.isArray(value) ? value : String(value).split(/[|,;/]/).map((item) => item.trim());
  return Array.from(new Set(raw.filter(Boolean))).slice(0, 2);
};

const makePlaceholderPassword = async () => {
  const value = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  return bcrypt.hash(value, 10);
};

const normalizeRow = (row) => {
  const normalized = {};
  Object.entries(row || {}).forEach(([key, value]) => {
    normalized[toKey(key)] = value;
  });
  return normalized;
};

const upsertStudent = async ({ row, collegeCode, defaultPasswordHash }) => {
  const normalized = normalizeRow(row);
  const { firstName, middleName, lastName } = splitName(normalized);

  const email = toLower(pick(normalized, ['email', 'institutional_email', 'personal_email']));
  const indexNo = toString(pick(normalized, ['index_no', 'index_number', 'index']));
  const applicationNumber = toString(
    pick(normalized, ['application_number', 'application_no', 'application'])
  );

  if (!email && !indexNo && !applicationNumber) {
    return { skipped: true, reason: 'missing student identifier (email/index/application)' };
  }

  const statusType = toLower(pick(normalized, ['category', 'student_type', 'status_type']));
  const isAlumni = statusType === 'alumni';
  const isAdmitted = statusType === 'admitted' || statusType === 'new';
  const admissionStatus = isAdmitted ? 'admitted' : pick(normalized, ['admission_status']) || 'admitted';

  let existing = null;
  if (email) {
    existing = await prisma.student.findFirst({ where: { collegeId: collegeCode, email } });
  }
  if (!existing && indexNo) {
    existing = await prisma.student.findFirst({ where: { collegeId: collegeCode, indexNo } });
  }
  if (!existing && applicationNumber) {
    existing = await prisma.student.findFirst({
      where: { collegeId: collegeCode, applicationNumber }
    });
  }

  const settings = {
    ...(existing?.settings || {}),
    personalEmail: toLower(pick(normalized, ['personal_email'])) || undefined,
    personalPhone: toString(pick(normalized, ['personal_phone', 'phone'])),
    passwordSetupRequired: true
  };

  const payload = {
    collegeId: collegeCode,
    userType: 'student',
    email: email || existing?.email || `student_${Date.now()}@placeholder.local`,
    passwordHash: existing?.passwordHash || defaultPasswordHash,
    firstName: firstName || existing?.firstName || '',
    lastName: lastName || existing?.lastName || '',
    title: toString(pick(normalized, ['title'])) || existing?.title || null,
    phone: toString(pick(normalized, ['phone', 'mobile'])) || existing?.phone || null,
    gender: toString(pick(normalized, ['gender'])) || existing?.gender || null,
    department: toString(pick(normalized, ['department'])) || existing?.department || null,
    program: toString(pick(normalized, ['program'])) || existing?.program || null,
    level: toString(pick(normalized, ['level'])) || existing?.level || null,
    indexNo: indexNo || existing?.indexNo || null,
    applicationNumber: applicationNumber || existing?.applicationNumber || null,
    hall: toString(pick(normalized, ['hall'])) || existing?.hall || null,
    cohortYear: toString(pick(normalized, ['cohort_year', 'cohort'])) || existing?.cohortYear || null,
    admissionStatus: admissionStatus || existing?.admissionStatus || 'admitted',
    year: toString(pick(normalized, ['year'])) || existing?.year || null,
    studentId: toString(pick(normalized, ['student_id'])) || existing?.studentId || null,
    status: isAlumni ? 'alumni' : toString(pick(normalized, ['status'])) || existing?.status || 'active',
    settings
  };

  if (existing) {
    await prisma.student.update({ where: { id: existing.id }, data: payload });
    return { updated: true };
  }
  await prisma.student.create({ data: payload });
  return { created: true };
};

const upsertAdmin = async ({ row, collegeCode, defaultPasswordHash }) => {
  const normalized = normalizeRow(row);
  const { firstName, lastName } = splitName(normalized);

  const institutionalEmail = toLower(pick(normalized, ['institutional_email', 'work_email', 'email']));
  const personalEmail = toLower(pick(normalized, ['personal_email', 'recovery_email']));
  const phone = toString(pick(normalized, ['phone', 'personal_phone', 'mobile']));
  const roles = normalizeRoles(pick(normalized, ['roles', 'role']));
  const mainRole = roles[0] || toString(pick(normalized, ['main_role'])) || 'registry';

  if (!institutionalEmail && !personalEmail && !phone) {
    return { skipped: true, reason: 'missing admin identifier (institutional/personal email or phone)' };
  }

  const primaryEmail = institutionalEmail || personalEmail || `admin_${Date.now()}@placeholder.local`;
  let existing = await prisma.admin.findFirst({ where: { collegeId: collegeCode, email: primaryEmail } });
  if (!existing && phone) {
    existing = await prisma.admin.findFirst({ where: { collegeId: collegeCode, phone } });
  }

  const settings = {
    ...(existing?.settings || {}),
    institutionalEmail: institutionalEmail || existing?.settings?.institutionalEmail || '',
    personalEmail: personalEmail || existing?.settings?.personalEmail || '',
    personalPhone: phone || existing?.settings?.personalPhone || '',
    passwordSetupRequired: true,
    firstLoginCompleted: false
  };

  const payload = {
    collegeId: collegeCode,
    userType: 'admin',
    email: primaryEmail,
    passwordHash: existing?.passwordHash || defaultPasswordHash,
    firstName: firstName || existing?.firstName || '',
    lastName: lastName || existing?.lastName || '',
    title: toString(pick(normalized, ['title'])) || existing?.title || null,
    phone: phone || existing?.phone || null,
    department: toString(pick(normalized, ['department'])) || existing?.department || null,
    bio: toString(pick(normalized, ['bio'])) || existing?.bio || null,
    roles: roles.length ? roles : existing?.roles || [mainRole],
    activeRole: toString(pick(normalized, ['active_role'])) || existing?.activeRole || mainRole,
    mainRole,
    isLecturer: toLower(pick(normalized, ['staff_type'])) === 'lecturer',
    staffType: toString(pick(normalized, ['staff_type'])) || existing?.staffType || 'administrator',
    status: toString(pick(normalized, ['status'])) || existing?.status || 'active',
    settings
  };

  if (payload.roles.length > 2) payload.roles = payload.roles.slice(0, 2);

  if (existing) {
    await prisma.admin.update({ where: { id: existing.id }, data: payload });
    return { updated: true };
  }
  await prisma.admin.create({ data: payload });
  return { created: true };
};

const ensureCollege = async (collegeCode, defaultCollegeName) => {
  const code = toLower(collegeCode);
  if (!code) throw new Error('college code is required');

  return prisma.college.upsert({
    where: { code },
    update: {},
    create: {
      code,
      name: defaultCollegeName || `${code.toUpperCase()} College`,
      settings: {
        emailDomains: [],
        indexPrefixes: []
      }
    }
  });
};

const run = async () => {
  const args = parseArgs(process.argv);
  const filePath = args.file;
  const collegeCode = args.college;
  const entity = toLower(args.entity || args.type);
  const collegeName = args['college-name'];

  if (!filePath || !collegeCode || !entity) {
    throw new Error(
      'Usage: node src/scripts/onboard.js --entity students|admins --college <code> --file <path> [--college-name \"Name\"]'
    );
  }

  const records = loadRecords(filePath);
  if (!records.length) {
    throw new Error('No records found in input file');
  }

  await connectDb();
  const college = await ensureCollege(collegeCode, collegeName);
  const defaultPasswordHash = await makePlaceholderPassword();

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const failures = [];

  for (let index = 0; index < records.length; index += 1) {
    try {
      let result;
      if (entity === 'students') {
        result = await upsertStudent({
          row: records[index],
          collegeCode: college.code,
          defaultPasswordHash
        });
      } else if (entity === 'admins') {
        result = await upsertAdmin({
          row: records[index],
          collegeCode: college.code,
          defaultPasswordHash
        });
      } else {
        throw new Error(`Unsupported entity type: ${entity}`);
      }

      if (result.created) created += 1;
      else if (result.updated) updated += 1;
      else skipped += 1;
    } catch (error) {
      failures.push({ row: index + 1, message: error.message || String(error) });
    }
  }

  console.log(JSON.stringify({ college: college.code, entity, total: records.length, created, updated, skipped, failures }, null, 2));
};

run()
  .catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeAllConnections();
  });
