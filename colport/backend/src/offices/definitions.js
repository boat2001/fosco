const { ValidationError, hasAnyRole } = require('./officeResource');

/*
 * Office record types. Each entry is one dedicated table (see prisma/schema.prisma)
 * and is served at /api/offices/<key>. `write` roles keep the records; `read` roles
 * can view them. The college leadership reads every office except counselling, whose
 * session records stay with the counsellor.
 */

const LEADERSHIP = ['principal', 'vice_principal'];

const text = (key, label, options = {}) => ({ key, label, type: 'text', ...options });
const longtext = (key, label, options = {}) => ({ key, label, type: 'longtext', ...options });
const int = (key, label, options = {}) => ({ key, label, type: 'int', ...options });
const money = (key, label, options = {}) => ({ key, label, type: 'money', ...options });
const date = (key, label, options = {}) => ({ key, label, type: 'date', ...options });
const time = (key, label, options = {}) => ({ key, label, type: 'time', ...options });
const email = (key, label, options = {}) => ({ key, label, type: 'email', ...options });
const choice = (key, label, choices, options = {}) => ({ key, label, type: 'enum', options: choices, ...options });
const status = (choices, options = {}) => choice('status', 'Status', choices, { required: true, default: choices[0], ...options });

const LEVELS = ['100', '200', '300', '400'];
const SEMESTERS = ['First', 'Second'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const INDEX_NO = {
  pattern: /^[A-Z0-9]+(\/[A-Z0-9]+){2,}$/i,
  patternMessage: 'Index number must include slashes, e.g. FSCE/PRI/21/0048.',
  maxLength: 40
};
const ACADEMIC_YEAR = {
  pattern: /^\d{4}\/\d{4}$/,
  patternMessage: 'Academic year must look like 2026/2027.',
  maxLength: 9
};

const today = () => new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
const ACTIVE_LOAN = 'On loan';

const notBefore = (later, earlier, message) => {
  if (later && earlier && later < earlier) throw new ValidationError(message);
};

/** Rejects a second record with the same value in `key` for this college (case-insensitive). */
const unique = (model, key, message) => async (data, existing, { prisma, collegeId }) => {
  if (!data[key]) return;
  const clash = await prisma[model].findFirst({
    where: {
      collegeId,
      [key]: { equals: data[key], mode: 'insensitive' },
      ...(existing ? { id: { not: existing.id } } : {})
    },
    select: { id: true }
  });
  if (clash) throw new ValidationError(message, 409);
};

/** Heads of department work within their own department; other readers see every department. */
const departmentScope = async (req, { prisma }) => {
  if (!hasAnyRole(req.user, ['hod']) || hasAnyRole(req.user, ['academic', ...LEADERSHIP])) return {};
  const admin = await prisma.admin.findFirst({
    where: { id: req.user.id, collegeId: req.collegeId },
    select: { department: true }
  });
  if (!admin?.department) {
    throw new ValidationError('Your staff record has no department. Ask Registry to set it, then try again.', 403);
  }
  return { department: admin.department };
};

const resources = [
  // ---- Academic Affairs -----------------------------------------------------
  {
    key: 'timetable',
    model: 'timetableSlot',
    entity: 'timetable_slot',
    singular: 'Timetable slot',
    title: 'Lecture timetable',
    office: 'academic',
    write: ['academic'],
    read: ['hod', ...LEADERSHIP],
    fields: [
      text('courseCode', 'Course code', { required: true, maxLength: 20 }),
      text('courseTitle', 'Course title', { required: true }),
      text('lecturer', 'Lecturer', { required: true }),
      choice('level', 'Level', LEVELS, { required: true }),
      choice('semester', 'Semester', SEMESTERS, { required: true }),
      choice('day', 'Day', DAYS, { required: true }),
      time('startTime', 'Starts', { required: true }),
      time('endTime', 'Ends', { required: true }),
      text('venue', 'Venue', { required: true }),
      status(['Scheduled', 'Moved', 'Cancelled'])
    ],
    columns: ['courseCode', 'courseTitle', 'lecturer', 'day', 'startTime', 'endTime', 'venue', 'level', 'status'],
    openStatuses: ['Scheduled', 'Moved'],
    orderBy: [{ semester: 'asc' }, { level: 'asc' }, { courseCode: 'asc' }],
    async validate(data, existing, { prisma, collegeId }) {
      if (data.endTime <= data.startTime) throw new ValidationError('The lecture must end after it starts.');
      if (data.status === 'Cancelled') return;
      const clash = await prisma.timetableSlot.findFirst({
        where: {
          collegeId,
          venue: { equals: data.venue, mode: 'insensitive' },
          day: data.day,
          semester: data.semester,
          status: { not: 'Cancelled' },
          startTime: { lt: data.endTime },
          endTime: { gt: data.startTime },
          ...(existing ? { id: { not: existing.id } } : {})
        }
      });
      if (clash) {
        throw new ValidationError(
          `${data.venue} is already booked on ${data.day} ${clash.startTime}–${clash.endTime} for ${clash.courseCode}.`,
          409
        );
      }
    }
  },
  {
    key: 'exams',
    model: 'examSchedule',
    entity: 'exam_schedule',
    singular: 'Exam',
    title: 'Examination schedule',
    office: 'academic',
    write: ['academic'],
    read: ['hod', 'registry', ...LEADERSHIP],
    fields: [
      text('courseCode', 'Course code', { required: true, maxLength: 20 }),
      text('courseTitle', 'Course title', { required: true }),
      choice('kind', 'Type', ['End of semester', 'Mid-semester', 'Resit'], { required: true }),
      choice('level', 'Level', LEVELS, { required: true }),
      date('examDate', 'Date', { required: true }),
      time('startTime', 'Starts', { required: true }),
      int('durationMinutes', 'Duration (minutes)', { required: true, min: 15, max: 360 }),
      text('venue', 'Venue', { required: true }),
      text('invigilator', 'Chief invigilator'),
      status(['Scheduled', 'Held', 'Postponed', 'Cancelled'])
    ],
    columns: ['courseCode', 'courseTitle', 'kind', 'examDate', 'startTime', 'venue', 'level', 'status'],
    openStatuses: ['Scheduled', 'Postponed'],
    orderBy: [{ examDate: 'asc' }, { startTime: 'asc' }]
  },

  // ---- Heads of Department --------------------------------------------------
  {
    key: 'allocations',
    model: 'courseAllocation',
    entity: 'course_allocation',
    singular: 'Course allocation',
    title: 'Course allocations',
    office: 'hod',
    write: ['hod'],
    read: ['academic', ...LEADERSHIP],
    scope: departmentScope,
    fields: [
      text('department', 'Department', { help: 'Filled in from your staff record for heads of department.' }),
      text('courseCode', 'Course code', { required: true, maxLength: 20 }),
      text('courseTitle', 'Course title', { required: true }),
      text('lecturer', 'Lecturer', { required: true }),
      choice('level', 'Level', LEVELS, { required: true }),
      choice('semester', 'Semester', SEMESTERS, { required: true }),
      int('creditHours', 'Credit hours', { required: true, min: 1, max: 6 }),
      text('academicYear', 'Academic year', { required: true, ...ACADEMIC_YEAR }),
      status(['Proposed', 'Confirmed', 'Withdrawn'])
    ],
    columns: ['courseCode', 'courseTitle', 'lecturer', 'level', 'semester', 'creditHours', 'department', 'status'],
    openStatuses: ['Proposed'],
    validate(data) {
      if (!data.department) throw new ValidationError('Department is required.');
    }
  },

  // ---- Quality Assurance ----------------------------------------------------
  {
    key: 'quality-reviews',
    model: 'qualityReview',
    entity: 'quality_review',
    singular: 'Review',
    title: 'Quality reviews',
    office: 'quality_assurance',
    write: ['quality_assurance'],
    read: ['academic', ...LEADERSHIP],
    fields: [
      text('title', 'Review', { required: true }),
      choice('area', 'Area', ['Teaching and learning', 'Assessment', 'Student support', 'Facilities', 'Administration'], { required: true }),
      text('reviewer', 'Lead reviewer', { required: true }),
      date('scheduledFor', 'Scheduled for', { required: true }),
      choice('rating', 'Rating', ['Exceeds', 'Meets', 'Partly meets', 'Does not meet']),
      longtext('findings', 'Findings'),
      status(['Planned', 'In progress', 'Completed', 'Follow-up required'])
    ],
    columns: ['title', 'area', 'reviewer', 'scheduledFor', 'rating', 'status'],
    openStatuses: ['Planned', 'In progress', 'Follow-up required']
  },

  // ---- Supported Teaching in Schools ---------------------------------------
  {
    key: 'placements',
    model: 'stsPlacement',
    entity: 'sts_placement',
    singular: 'Placement',
    title: 'School placements',
    office: 'sts',
    write: ['sts'],
    read: ['academic', ...LEADERSHIP],
    fields: [
      text('indexNo', 'Index number', { required: true, ...INDEX_NO }),
      text('studentName', 'Student', { required: true }),
      text('school', 'Partner school', { required: true }),
      text('district', 'District', { required: true }),
      text('mentor', 'Mentor'),
      text('supervisor', 'College supervisor'),
      date('startDate', 'Starts', { required: true }),
      date('endDate', 'Ends'),
      status(['Pending', 'Placed', 'Completed', 'Withdrawn'])
    ],
    columns: ['indexNo', 'studentName', 'school', 'district', 'supervisor', 'startDate', 'status'],
    openStatuses: ['Pending', 'Placed'],
    validate(data) {
      notBefore(data.endDate, data.startDate, 'The placement must end after it starts.');
    }
  },
  {
    key: 'sts-assessments',
    model: 'stsAssessment',
    entity: 'sts_assessment',
    singular: 'Assessment',
    title: 'Teaching practice scores',
    office: 'sts',
    write: ['sts'],
    read: ['academic', ...LEADERSHIP],
    fields: [
      text('indexNo', 'Index number', { required: true, ...INDEX_NO }),
      text('studentName', 'Student', { required: true }),
      text('assessor', 'Assessor', { required: true }),
      date('visitDate', 'Visit date', { required: true }),
      text('lessonTopic', 'Lesson observed'),
      int('score', 'Score (out of 100)', { required: true, min: 0, max: 100 }),
      longtext('remarks', 'Remarks'),
      status(['Draft', 'Submitted', 'Moderated'])
    ],
    columns: ['indexNo', 'studentName', 'assessor', 'visitDate', 'score', 'status'],
    openStatuses: ['Draft', 'Submitted'],
    orderBy: { visitDate: 'desc' }
  },

  // ---- Student Affairs ------------------------------------------------------
  {
    key: 'welfare-cases',
    model: 'welfareCase',
    entity: 'welfare_case',
    singular: 'Case',
    title: 'Student cases',
    office: 'student_affairs',
    write: ['student_affairs'],
    read: LEADERSHIP,
    fields: [
      text('studentName', 'Student', { required: true }),
      text('indexNo', 'Index number', INDEX_NO),
      choice('category', 'Category', ['Welfare', 'Discipline', 'Accommodation', 'Health', 'Financial', 'Other'], { required: true }),
      choice('priority', 'Priority', ['Low', 'Medium', 'High'], { required: true, default: 'Medium' }),
      longtext('summary', 'Summary', { required: true }),
      text('assignedTo', 'Assigned to'),
      status(['Open', 'In progress', 'Referred', 'Resolved'])
    ],
    columns: ['studentName', 'indexNo', 'category', 'priority', 'assignedTo', 'status'],
    openStatuses: ['Open', 'In progress', 'Referred']
  },
  {
    key: 'submissions',
    model: 'studentSubmission',
    entity: 'student_submission',
    singular: 'Submission',
    title: 'Student submissions',
    office: 'student_affairs',
    write: ['student_affairs'],
    read: ['src', ...LEADERSHIP],
    fields: [
      text('title', 'Subject', { required: true }),
      text('submittedBy', 'Submitted by', { required: true }),
      choice('kind', 'Type', ['Petition', 'Request', 'Proposal', 'Complaint'], { required: true }),
      date('receivedOn', 'Received on', { required: true }),
      longtext('summary', 'Summary', { required: true }),
      longtext('response', 'Response'),
      status(['Received', 'Under review', 'Responded', 'Closed'])
    ],
    columns: ['title', 'submittedBy', 'kind', 'receivedOn', 'status'],
    openStatuses: ['Received', 'Under review'],
    orderBy: { receivedOn: 'desc' }
  },

  // ---- Counselling (confidential: counsellor only) -------------------------
  {
    key: 'counselling-sessions',
    model: 'counsellingSession',
    entity: 'counselling_session',
    singular: 'Session',
    title: 'Counselling sessions',
    office: 'counsellor',
    write: ['counsellor'],
    read: [],
    fields: [
      text('clientName', 'Client', { required: true }),
      text('indexNo', 'Index number', INDEX_NO),
      choice('concern', 'Concern', ['Academic', 'Personal', 'Career', 'Health', 'Financial', 'Other'], { required: true }),
      date('sessionDate', 'Session date', { required: true }),
      date('followUpDate', 'Follow-up'),
      longtext('notes', 'Notes'),
      status(['Scheduled', 'Held', 'Follow-up', 'Referred', 'Closed'])
    ],
    columns: ['clientName', 'concern', 'sessionDate', 'followUpDate', 'status'],
    openStatuses: ['Scheduled', 'Follow-up'],
    orderBy: { sessionDate: 'desc' },
    validate(data) {
      notBefore(data.followUpDate, data.sessionDate, 'The follow-up must be on or after the session date.');
    }
  },
  {
    key: 'guidance',
    model: 'guidanceProgramme',
    entity: 'guidance_programme',
    singular: 'Programme',
    title: 'Guidance programmes',
    office: 'counsellor',
    write: ['counsellor'],
    read: ['student_affairs', ...LEADERSHIP],
    fields: [
      text('title', 'Programme', { required: true }),
      text('audience', 'Audience', { required: true }),
      text('facilitator', 'Facilitator', { required: true }),
      date('programmeDate', 'Date', { required: true }),
      text('venue', 'Venue', { required: true }),
      int('attendance', 'Attendance', { min: 0 }),
      status(['Planned', 'Held', 'Cancelled'])
    ],
    columns: ['title', 'audience', 'facilitator', 'programmeDate', 'venue', 'attendance', 'status'],
    openStatuses: ['Planned'],
    orderBy: { programmeDate: 'desc' }
  },

  // ---- Halls ----------------------------------------------------------------
  {
    key: 'hall-allocations',
    model: 'hallAllocation',
    entity: 'hall_allocation',
    singular: 'Allocation',
    title: 'Room allocations',
    office: 'hall_master',
    write: ['hall_master'],
    read: ['student_affairs', ...LEADERSHIP],
    fields: [
      text('hall', 'Hall', { required: true }),
      text('room', 'Room', { required: true, maxLength: 20 }),
      text('bed', 'Bed', { maxLength: 10 }),
      text('indexNo', 'Index number', { required: true, ...INDEX_NO }),
      text('studentName', 'Student', { required: true }),
      text('academicYear', 'Academic year', { required: true, ...ACADEMIC_YEAR }),
      status(['Allocated', 'Checked in', 'Checked out', 'Revoked'])
    ],
    columns: ['hall', 'room', 'bed', 'indexNo', 'studentName', 'academicYear', 'status'],
    openStatuses: ['Allocated', 'Checked in'],
    async validate(data, existing, { prisma, collegeId }) {
      if (!['Allocated', 'Checked in'].includes(data.status)) return;
      const others = {
        collegeId,
        academicYear: data.academicYear,
        status: { in: ['Allocated', 'Checked in'] },
        ...(existing ? { id: { not: existing.id } } : {})
      };
      const student = await prisma.hallAllocation.findFirst({
        where: { ...others, indexNo: { equals: data.indexNo, mode: 'insensitive' } }
      });
      if (student) {
        throw new ValidationError(`${data.indexNo} already has ${student.hall} room ${student.room} for ${data.academicYear}.`, 409);
      }
      if (!data.bed) return;
      const bed = await prisma.hallAllocation.findFirst({
        where: {
          ...others,
          hall: { equals: data.hall, mode: 'insensitive' },
          room: { equals: data.room, mode: 'insensitive' },
          bed: { equals: data.bed, mode: 'insensitive' }
        }
      });
      if (bed) throw new ValidationError(`${data.hall} room ${data.room} bed ${data.bed} is already taken by ${bed.indexNo}.`, 409);
    }
  },
  {
    key: 'hall-incidents',
    model: 'hallIncident',
    entity: 'hall_incident',
    singular: 'Incident',
    title: 'Hall incidents',
    office: 'hall_master',
    write: ['hall_master'],
    read: ['student_affairs', ...LEADERSHIP],
    fields: [
      text('title', 'Incident', { required: true }),
      text('hall', 'Hall', { required: true }),
      text('room', 'Room', { maxLength: 20 }),
      text('reportedBy', 'Reported by', { required: true }),
      date('occurredOn', 'Date', { required: true }),
      choice('severity', 'Severity', ['Minor', 'Moderate', 'Serious'], { required: true }),
      longtext('details', 'Details'),
      status(['Open', 'Investigating', 'Resolved'])
    ],
    columns: ['title', 'hall', 'room', 'occurredOn', 'severity', 'status'],
    openStatuses: ['Open', 'Investigating'],
    orderBy: { occurredOn: 'desc' }
  },

  // ---- SRC ------------------------------------------------------------------
  {
    key: 'src-activities',
    model: 'srcActivity',
    entity: 'src_activity',
    singular: 'Activity',
    title: 'SRC activities',
    office: 'src',
    write: ['src'],
    read: ['student_affairs', ...LEADERSHIP],
    fields: [
      text('title', 'Activity', { required: true }),
      choice('kind', 'Type', ['Event', 'Project', 'Meeting', 'Campaign'], { required: true }),
      text('lead', 'Led by', { required: true }),
      date('activityDate', 'Date', { required: true }),
      money('budget', 'Budget (GHS)'),
      status(['Planned', 'Approved', 'Completed', 'Cancelled'])
    ],
    columns: ['title', 'kind', 'lead', 'activityDate', 'budget', 'status'],
    openStatuses: ['Planned', 'Approved'],
    orderBy: { activityDate: 'desc' }
  },
  {
    key: 'src-desk',
    model: 'srcDeskItem',
    entity: 'src_desk_item',
    singular: 'Issue',
    title: 'Student issues desk',
    office: 'src',
    write: ['src'],
    read: ['student_affairs', ...LEADERSHIP],
    fields: [
      text('title', 'Issue', { required: true }),
      text('raisedBy', 'Raised by', { required: true }),
      choice('category', 'Category', ['Academic', 'Welfare', 'Facilities', 'Finance', 'Other'], { required: true }),
      longtext('details', 'Details', { required: true }),
      text('escalatedTo', 'Escalated to'),
      status(['Open', 'Escalated', 'Resolved'])
    ],
    columns: ['title', 'raisedBy', 'category', 'escalatedTo', 'status'],
    openStatuses: ['Open', 'Escalated']
  },

  // ---- Procurement ----------------------------------------------------------
  {
    key: 'requisitions',
    model: 'purchaseRequisition',
    entity: 'purchase_requisition',
    singular: 'Requisition',
    title: 'Purchase requisitions',
    office: 'procurement',
    write: ['procurement'],
    read: ['finance_office', 'auditor', 'stores', ...LEADERSHIP],
    fields: [
      text('item', 'Item', { required: true }),
      text('department', 'Requesting department', { required: true }),
      int('quantity', 'Quantity', { required: true, min: 1 }),
      money('unitCost', 'Unit cost (GHS)', { required: true }),
      text('supplier', 'Supplier'),
      date('neededBy', 'Needed by'),
      status(['Requested', 'Approved', 'Ordered', 'Delivered', 'Rejected'])
    ],
    columns: ['item', 'department', 'quantity', 'unitCost', 'totalCost', 'supplier', 'neededBy', 'status'],
    derived: { totalCost: { label: 'Total (GHS)', type: 'money' } },
    openStatuses: ['Requested', 'Approved', 'Ordered'],
    decorate: (row) => ({
      ...row,
      totalCost: row.unitCost == null ? null : (Number(row.unitCost) * row.quantity).toFixed(2)
    })
  },
  {
    key: 'suppliers',
    model: 'supplier',
    entity: 'supplier',
    singular: 'Supplier',
    title: 'Suppliers',
    office: 'procurement',
    write: ['procurement'],
    read: ['finance_office', 'auditor', 'stores', ...LEADERSHIP],
    fields: [
      text('name', 'Supplier', { required: true }),
      text('category', 'Supplies', { required: true }),
      text('contactPerson', 'Contact person'),
      text('phone', 'Phone', { maxLength: 30, pattern: /^\+?[0-9 ()-]{7,30}$/, patternMessage: 'Phone must contain digits only, e.g. 024 123 4567.' }),
      email('email', 'Email'),
      status(['Active', 'Suspended', 'Inactive'])
    ],
    columns: ['name', 'category', 'contactPerson', 'phone', 'email', 'status'],
    attention: { values: ['Active'], label: 'active' },
    orderBy: { name: 'asc' },
    validate: unique('supplier', 'name', 'A supplier with that name already exists.')
  },

  // ---- Stores ---------------------------------------------------------------
  {
    key: 'stock',
    model: 'stockItem',
    entity: 'stock_item',
    singular: 'Stock item',
    title: 'Stock',
    office: 'stores',
    write: ['stores'],
    read: ['procurement', 'auditor', ...LEADERSHIP],
    fields: [
      text('name', 'Item', { required: true }),
      text('category', 'Category', { required: true }),
      text('unit', 'Unit', { required: true, maxLength: 30, help: 'e.g. box, ream, litre' }),
      int('quantity', 'Opening quantity', {
        required: true, min: 0, default: 0, createOnly: true, columnLabel: 'In stock',
        help: 'After this, quantities change only through receipts and issues.'
      }),
      int('reorderLevel', 'Reorder at', { required: true, min: 0 }),
      text('location', 'Store location'),
      status(['Active', 'Discontinued'])
    ],
    columns: ['name', 'category', 'quantity', 'unit', 'reorderLevel', 'level', 'location', 'status'],
    derived: { level: { label: 'Stock level', type: 'enum' } },
    attention: { key: 'level', values: ['Reorder'], label: 'to reorder' },
    orderBy: { name: 'asc' },
    decorate: (row) => ({ ...row, level: row.quantity <= row.reorderLevel ? 'Reorder' : 'In stock' }),
    validate: unique('stockItem', 'name', 'A stock item with that name already exists.')
  },
  {
    key: 'stock-movements',
    model: 'stockMovement',
    entity: 'stock_movement',
    singular: 'Movement',
    title: 'Receipts and issues',
    office: 'stores',
    write: ['stores'],
    read: ['procurement', 'auditor', ...LEADERSHIP],
    updatable: false,
    fields: [
      { key: 'stockItemId', label: 'Item', type: 'ref', ref: 'stock', relation: 'stockItem', labelField: 'name', required: true },
      choice('direction', 'Movement', ['Received', 'Issued'], { required: true }),
      int('quantity', 'Quantity', { required: true, min: 1 }),
      text('party', 'Supplier or department', { required: true }),
      text('reference', 'Reference', { maxLength: 60, help: 'Waybill, SRV or requisition number' }),
      date('movedOn', 'Date', { required: true })
    ],
    columns: ['movedOn', 'stockItemId', 'direction', 'quantity', 'party', 'reference'],
    orderBy: [{ movedOn: 'desc' }, { createdAt: 'desc' }],
    // Movements are the ledger: they cannot be edited, and each one moves the item's balance.
    async onCreate(record, { tx, collegeId }) {
      const item = await tx.stockItem.findFirst({ where: { id: record.stockItemId, collegeId } });
      if (!item) throw new ValidationError('Choose an item from the stock list.');
      const change = record.direction === 'Issued' ? -record.quantity : record.quantity;
      if (item.quantity + change < 0) {
        throw new ValidationError(`Only ${item.quantity} ${item.unit} of ${item.name} in stock.`, 409);
      }
      // The guard re-checks the balance at write time, so two issues cannot both spend the same stock.
      const { count } = await tx.stockItem.updateMany({
        where: { id: item.id, quantity: { gte: Math.max(0, -change) } },
        data: { quantity: { increment: change } }
      });
      if (!count) throw new ValidationError(`Not enough ${item.name} in stock.`, 409);
      return tx.stockMovement.create({ data: record });
    }
  },

  // ---- Maintenance ----------------------------------------------------------
  {
    key: 'work-orders',
    model: 'workOrder',
    entity: 'work_order',
    singular: 'Work order',
    title: 'Work orders',
    office: 'maintenance',
    write: ['maintenance'],
    read: ['estate', ...LEADERSHIP],
    fields: [
      text('title', 'Fault or job', { required: true }),
      text('location', 'Location', { required: true }),
      choice('category', 'Trade', ['Electrical', 'Plumbing', 'Carpentry', 'Masonry', 'Grounds', 'Other'], { required: true }),
      choice('priority', 'Priority', ['Low', 'Medium', 'High', 'Urgent'], { required: true, default: 'Medium' }),
      text('reportedBy', 'Reported by', { required: true }),
      text('assignedTo', 'Assigned to'),
      date('dueDate', 'Due'),
      status(['Open', 'Assigned', 'In progress', 'Completed', 'Cancelled'])
    ],
    columns: ['title', 'location', 'category', 'priority', 'assignedTo', 'dueDate', 'status'],
    openStatuses: ['Open', 'Assigned', 'In progress']
  },
  {
    key: 'planned-maintenance',
    model: 'maintenanceSchedule',
    entity: 'maintenance_schedule',
    singular: 'Schedule',
    title: 'Planned maintenance',
    office: 'maintenance',
    write: ['maintenance'],
    read: ['estate', ...LEADERSHIP],
    fields: [
      text('asset', 'Asset', { required: true }),
      text('task', 'Task', { required: true }),
      choice('frequency', 'Frequency', ['Weekly', 'Monthly', 'Quarterly', 'Yearly'], { required: true }),
      date('nextDue', 'Next due', { required: true }),
      date('lastDone', 'Last done'),
      text('assignedTo', 'Assigned to'),
      status(['Active', 'Paused'])
    ],
    columns: ['asset', 'task', 'frequency', 'nextDue', 'lastDone', 'assignedTo', 'status'],
    attention: { values: ['Active'], label: 'active' },
    orderBy: { nextDue: 'asc' }
  },

  // ---- Estate ---------------------------------------------------------------
  {
    key: 'properties',
    model: 'estateProperty',
    entity: 'estate_property',
    singular: 'Property',
    title: 'Properties',
    office: 'estate',
    write: ['estate'],
    read: ['maintenance', 'auditor', ...LEADERSHIP],
    fields: [
      text('name', 'Property', { required: true }),
      choice('kind', 'Type', ['Lecture block', 'Hall', 'Office', 'Staff housing', 'Land', 'Other'], { required: true }),
      text('location', 'Location', { required: true }),
      choice('condition', 'Condition', ['Good', 'Fair', 'Poor', 'Unsafe'], { required: true }),
      text('occupancy', 'Occupied by'),
      status(['In use', 'Vacant', 'Under repair', 'Decommissioned'])
    ],
    columns: ['name', 'kind', 'location', 'condition', 'occupancy', 'status'],
    attention: { values: ['Under repair'], label: 'under repair' },
    orderBy: { name: 'asc' },
    validate: unique('estateProperty', 'name', 'A property with that name already exists.')
  },
  {
    key: 'estate-projects',
    model: 'estateProject',
    entity: 'estate_project',
    singular: 'Project',
    title: 'Estate projects',
    office: 'estate',
    write: ['estate'],
    read: ['maintenance', 'auditor', 'procurement', ...LEADERSHIP],
    fields: [
      text('title', 'Project', { required: true }),
      text('location', 'Location', { required: true }),
      text('contractor', 'Contractor'),
      money('budget', 'Budget (GHS)', { required: true }),
      date('startDate', 'Start'),
      date('dueDate', 'Due'),
      int('progress', 'Progress (%)', { required: true, min: 0, max: 100, default: 0 }),
      status(['Planned', 'Ongoing', 'Stalled', 'Completed'])
    ],
    columns: ['title', 'location', 'contractor', 'budget', 'dueDate', 'progress', 'status'],
    openStatuses: ['Planned', 'Ongoing', 'Stalled'],
    validate(data) {
      notBefore(data.dueDate, data.startDate, 'The due date must be after the start date.');
      if (data.status === 'Completed' && data.progress !== 100) {
        throw new ValidationError('Set progress to 100% before marking the project completed.');
      }
    }
  },

  // ---- Transport ------------------------------------------------------------
  {
    key: 'vehicles',
    model: 'vehicle',
    entity: 'vehicle',
    singular: 'Vehicle',
    title: 'Fleet',
    office: 'transport',
    write: ['transport'],
    read: LEADERSHIP,
    fields: [
      text('registration', 'Registration', {
        required: true, maxLength: 20,
        pattern: /^[A-Z0-9][A-Z0-9 -]{2,19}$/i, patternMessage: 'Registration should look like GR 1234-21.'
      }),
      text('makeModel', 'Make and model', { required: true }),
      int('seats', 'Seats', { required: true, min: 1, max: 100 }),
      text('driver', 'Assigned driver'),
      date('nextServiceDue', 'Next service'),
      status(['Available', 'On trip', 'In service', 'Out of use'])
    ],
    columns: ['registration', 'makeModel', 'seats', 'driver', 'nextServiceDue', 'status'],
    attention: { values: ['Available'], label: 'available' },
    orderBy: { registration: 'asc' },
    validate: unique('vehicle', 'registration', 'A vehicle with that registration is already on the fleet list.')
  },
  {
    key: 'trips',
    model: 'transportTrip',
    entity: 'transport_trip',
    singular: 'Trip',
    title: 'Trips',
    office: 'transport',
    write: ['transport'],
    read: LEADERSHIP,
    fields: [
      { key: 'vehicleId', label: 'Vehicle', type: 'ref', ref: 'vehicles', relation: 'vehicle', labelField: 'registration', required: true },
      text('destination', 'Destination', { required: true }),
      text('purpose', 'Purpose', { required: true }),
      text('requestedBy', 'Requested by', { required: true }),
      text('driver', 'Driver'),
      date('departsOn', 'Departs', { required: true }),
      date('returnsOn', 'Returns'),
      int('passengers', 'Passengers', { min: 0, max: 100 }),
      status(['Requested', 'Approved', 'Completed', 'Cancelled'])
    ],
    columns: ['departsOn', 'returnsOn', 'vehicleId', 'destination', 'purpose', 'requestedBy', 'status'],
    openStatuses: ['Requested', 'Approved'],
    orderBy: { departsOn: 'desc' },
    async validate(data, existing, { prisma, collegeId }) {
      notBefore(data.returnsOn, data.departsOn, 'The return date must be on or after the departure date.');
      const vehicle = await prisma.vehicle.findFirst({ where: { id: data.vehicleId, collegeId } });
      if (!vehicle) throw new ValidationError('Choose a vehicle from the fleet list.');
      if (!['Requested', 'Approved'].includes(data.status)) return;
      if (vehicle.status === 'Out of use') throw new ValidationError(`${vehicle.registration} is out of use.`, 409);
      if (data.passengers && data.passengers > vehicle.seats) {
        throw new ValidationError(`${vehicle.registration} seats ${vehicle.seats}; this trip has ${data.passengers} passengers.`);
      }
      const ends = data.returnsOn || data.departsOn;
      const clash = await prisma.transportTrip.findFirst({
        where: {
          collegeId,
          vehicleId: vehicle.id,
          status: { in: ['Requested', 'Approved'] },
          departsOn: { lte: ends },
          OR: [{ returnsOn: { gte: data.departsOn } }, { returnsOn: null, departsOn: { gte: data.departsOn } }],
          ...(existing ? { id: { not: existing.id } } : {})
        }
      });
      if (clash) {
        throw new ValidationError(`${vehicle.registration} is already booked for a trip to ${clash.destination} on those dates.`, 409);
      }
    }
  },

  // ---- Library --------------------------------------------------------------
  {
    key: 'library-items',
    model: 'libraryItem',
    entity: 'library_item',
    singular: 'Title',
    title: 'Catalogue',
    office: 'librarian',
    write: ['librarian'],
    read: LEADERSHIP,
    fields: [
      text('title', 'Title', { required: true, maxLength: 300 }),
      text('author', 'Author', { required: true }),
      text('isbn', 'ISBN', { maxLength: 17, pattern: /^[0-9-]{10,17}X?$/i, patternMessage: 'ISBN must be 10 or 13 digits.' }),
      text('category', 'Subject', { required: true }),
      text('shelfMark', 'Shelf mark', { maxLength: 40 }),
      int('copies', 'Copies', { required: true, min: 1, max: 10000 }),
      int('available', 'Available', { readOnly: true }),
      status(['Available', 'Withdrawn'])
    ],
    columns: ['title', 'author', 'category', 'shelfMark', 'copies', 'available', 'status'],
    orderBy: { title: 'asc' },
    onCreate(record, { tx }) {
      return tx.libraryItem.create({ data: { ...record, available: record.copies } });
    },
    async onUpdate(existing, data, { tx }) {
      if (data.copies === undefined || data.copies === existing.copies) {
        return tx.libraryItem.update({ where: { id: existing.id }, data });
      }
      const onLoan = existing.copies - existing.available;
      if (data.copies < onLoan) {
        throw new ValidationError(`${onLoan} copies are on loan, so there must be at least ${onLoan}.`, 409);
      }
      return tx.libraryItem.update({ where: { id: existing.id }, data: { ...data, available: data.copies - onLoan } });
    }
  },
  {
    key: 'library-loans',
    model: 'libraryLoan',
    entity: 'library_loan',
    singular: 'Loan',
    title: 'Loans',
    office: 'librarian',
    write: ['librarian'],
    read: LEADERSHIP,
    fields: [
      { key: 'libraryItemId', label: 'Title', type: 'ref', ref: 'library-items', relation: 'libraryItem', labelField: 'title', required: true, createOnly: true },
      text('borrowerName', 'Borrower', { required: true }),
      text('borrowerId', 'Index or staff number', { required: true, maxLength: 40 }),
      date('issuedOn', 'Issued', { required: true, createOnly: true }),
      date('dueOn', 'Due', { required: true }),
      date('returnedOn', 'Returned', { readOnly: true }),
      status(['On loan', 'Returned', 'Lost'])
    ],
    columns: ['libraryItemId', 'borrowerName', 'borrowerId', 'issuedOn', 'dueOn', 'returnedOn', 'dueState'],
    derived: { dueState: { label: 'Status', type: 'enum' } },
    attention: { values: ['On loan'], label: 'on loan' },
    orderBy: [{ issuedOn: 'desc' }, { createdAt: 'desc' }],
    decorate: (row) => ({
      ...row,
      dueState: row.status === ACTIVE_LOAN && new Date(row.dueOn) < today() ? 'Overdue' : row.status
    }),
    validate(data) {
      notBefore(data.dueOn, data.issuedOn, 'The due date must be on or after the issue date.');
    },
    async onCreate(record, { tx, collegeId }) {
      if (record.status !== ACTIVE_LOAN) throw new ValidationError('A new loan starts as "On loan".');
      const item = await tx.libraryItem.findFirst({ where: { id: record.libraryItemId, collegeId } });
      if (!item) throw new ValidationError('Choose a title from the catalogue.');
      if (item.status === 'Withdrawn') throw new ValidationError(`${item.title} has been withdrawn.`, 409);
      const { count } = await tx.libraryItem.updateMany({
        where: { id: item.id, available: { gt: 0 } },
        data: { available: { decrement: 1 } }
      });
      if (!count) throw new ValidationError(`All copies of ${item.title} are on loan.`, 409);
      return tx.libraryLoan.create({ data: record });
    },
    // Returning a copy puts it back on the shelf; a lost copy leaves the collection.
    async onUpdate(existing, data, { tx }) {
      const next = data.status ?? existing.status;
      if (existing.status !== ACTIVE_LOAN && next !== existing.status) {
        throw new ValidationError('This loan is closed. Issue a new loan instead.', 409);
      }
      if (existing.status === ACTIVE_LOAN && next === 'Returned') {
        await tx.libraryItem.update({ where: { id: existing.libraryItemId }, data: { available: { increment: 1 } } });
        data.returnedOn = today();
      } else if (existing.status === ACTIVE_LOAN && next === 'Lost') {
        await tx.libraryItem.update({ where: { id: existing.libraryItemId }, data: { copies: { decrement: 1 } } });
      }
      return tx.libraryLoan.update({ where: { id: existing.id }, data });
    }
  },

  // ---- College Secretary ----------------------------------------------------
  {
    key: 'correspondence',
    model: 'correspondence',
    entity: 'correspondence',
    singular: 'Letter',
    title: 'Correspondence register',
    office: 'secretary',
    write: ['secretary'],
    read: LEADERSHIP,
    fields: [
      text('reference', 'Reference', { required: true, maxLength: 60 }),
      text('subject', 'Subject', { required: true, maxLength: 300 }),
      choice('direction', 'Direction', ['Incoming', 'Outgoing'], { required: true }),
      text('party', 'From / to', { required: true }),
      date('dated', 'Dated', { required: true }),
      text('assignedTo', 'For action by'),
      status(['Received', 'Actioned', 'Sent', 'Filed'])
    ],
    columns: ['reference', 'subject', 'direction', 'party', 'dated', 'assignedTo', 'status'],
    openStatuses: ['Received'],
    orderBy: { dated: 'desc' },
    validate: unique('correspondence', 'reference', 'That reference number is already in the register.')
  },
  {
    key: 'meetings',
    model: 'meeting',
    entity: 'meeting',
    singular: 'Meeting',
    title: 'Meetings',
    office: 'secretary',
    write: ['secretary'],
    read: LEADERSHIP,
    fields: [
      text('title', 'Meeting', { required: true }),
      text('body', 'Board or committee', { required: true }),
      date('meetingDate', 'Date', { required: true }),
      time('startTime', 'Time'),
      text('venue', 'Venue', { required: true }),
      longtext('agenda', 'Agenda'),
      status(['Scheduled', 'Held', 'Minutes circulated', 'Cancelled'])
    ],
    columns: ['title', 'body', 'meetingDate', 'startTime', 'venue', 'status'],
    openStatuses: ['Scheduled', 'Held'],
    orderBy: { meetingDate: 'desc' }
  },

  // ---- Internal Audit -------------------------------------------------------
  {
    key: 'audit-findings',
    model: 'auditFinding',
    entity: 'audit_finding',
    singular: 'Finding',
    title: 'Audit findings',
    office: 'auditor',
    write: ['auditor'],
    read: LEADERSHIP,
    fields: [
      text('title', 'Finding', { required: true }),
      choice('area', 'Area', ['Finance', 'Procurement', 'Stores', 'Estate', 'Payroll', 'Systems', 'Other'], { required: true }),
      choice('severity', 'Severity', ['Low', 'Medium', 'High', 'Critical'], { required: true }),
      longtext('detail', 'Observation', { required: true }),
      longtext('recommendation', 'Recommendation'),
      text('owner', 'Responsible officer', { required: true }),
      date('dueDate', 'Respond by'),
      status(['Open', 'Management response', 'Resolved', 'Closed'])
    ],
    columns: ['title', 'area', 'severity', 'owner', 'dueDate', 'status'],
    openStatuses: ['Open', 'Management response']
  }
];

/*
 * Lectures: a lecturer's own courses and timetable, read-only. Allocations and
 * timetable slots name the lecturer as text, so a record is theirs when it
 * carries both their first and last name. Heads of department and Academic
 * Affairs keep the records; lecturers see what they have been given.
 */
const lecturerScope = async (req, { prisma }) => {
  const admin = await prisma.admin.findFirst({
    where: { id: req.user.id, collegeId: req.collegeId },
    select: { firstName: true, lastName: true }
  });
  const names = [admin?.firstName, admin?.lastName].map((name) => String(name || '').trim()).filter(Boolean);
  if (!names.length) throw new ValidationError('Your staff record has no name. Ask Registry to update it, then try again.', 403);
  return { AND: names.map((name) => ({ lecturer: { contains: name, mode: 'insensitive' } })) };
};

const lecturerView = (key, overrides) => {
  const { validate, ...base } = resources.find((resource) => resource.key === key);
  return { ...base, viewOf: key, office: 'lecturer', write: [], read: ['lecturer'], scope: lecturerScope, ...overrides };
};

resources.push(
  lecturerView('timetable', {
    key: 'my-lectures',
    singular: 'Lecture',
    title: 'My lecture timetable',
    columns: ['courseCode', 'courseTitle', 'day', 'startTime', 'endTime', 'venue', 'level', 'semester', 'status'],
    orderBy: [{ semester: 'asc' }, { day: 'asc' }, { startTime: 'asc' }]
  }),
  lecturerView('allocations', {
    key: 'my-courses',
    singular: 'Course',
    title: 'My courses',
    columns: ['courseCode', 'courseTitle', 'level', 'semester', 'creditHours', 'academicYear', 'department', 'status'],
    openStatuses: ['Proposed'],
    orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }, { courseCode: 'asc' }]
  })
);

const byKey = new Map(resources.map((resource) => [resource.key, resource]));

module.exports = { resources, byKey, LEADERSHIP };
