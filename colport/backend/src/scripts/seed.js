const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const { prisma, connectDb, closeAllConnections } = require('../config/db');

dotenv.config();

const upsertBy = async (delegate, where, data) => {
  if (!delegate || typeof delegate.findFirst !== 'function') {
    return null;
  }
  const existing = await delegate.findFirst({ where });
  if (existing) {
    return delegate.update({ where: { id: existing.id }, data });
  }
  return delegate.create({ data });
};

const seed = async () => {
  await connectDb();

  const college = await prisma.college.upsert({
    where: { code: 'foso' },
    update: { name: 'Fosco College of Education', city: 'Foso', country: 'Ghana', primaryColor: '#27834b', logoUrl: '/fosco.png' },
    create: { name: 'Fosco College of Education', code: 'foso', city: 'Foso', country: 'Ghana', primaryColor: '#27834b', logoUrl: '/fosco.png' }
  });

  const adminDefaultPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@123';
  const studentDefaultPassword = process.env.SEED_STUDENT_PASSWORD || 'ChangeMe@123';
  const seededStudentEmail = process.env.SEED_STUDENT_EMAIL || 'adjekwaboat@gmail.com';
  const seededStudentPhone = process.env.SEED_STUDENT_PHONE || '0591661816';
  const seededStudentIndexNo = process.env.SEED_STUDENT_INDEX_NO || 'FSCE/PRI/21/0048';
  const seededStudentApplicationNumber = process.env.SEED_STUDENT_APPLICATION_NUMBER || '1815611';
  const adminPass = await bcrypt.hash(adminDefaultPassword, 10);
  const studentPass = await bcrypt.hash(studentDefaultPassword, 10);

  const adminSeeds = [
    { role: 'it_office', email: 'it@fosco.edu', firstName: 'Eddie', lastName: 'Essel Dadzie', title: 'Mr.', staffType: 'administrator' },
    { role: 'principal', email: 'principal@fosco.edu', firstName: 'Akosua', lastName: 'Mensah', title: 'Dr.', staffType: 'lecturer' },
    { role: 'vice_principal', email: 'vice@fosco.edu', firstName: 'Kwame', lastName: 'Asare', title: 'Dr.', staffType: 'lecturer' },
    { role: 'accounts_office', email: 'accounts@fosco.edu', firstName: 'Ama', lastName: 'Owusu', title: 'Mrs.', staffType: 'administrator' },
    { role: 'finance_office', email: 'finance@fosco.edu', firstName: 'Yaw', lastName: 'Boateng', title: 'Mr.', staffType: 'administrator' },
    { role: 'registry', email: 'registry@fosco.edu', firstName: 'Vida', lastName: 'Adu', title: 'Mrs.', staffType: 'lecturer' },
    // Offices served by /api/offices; one account each so every dashboard can be tried.
    { role: 'academic', email: 'academic@fosco.edu', firstName: 'Comfort', lastName: 'Ansah', title: 'Dr.', staffType: 'lecturer' },
    { role: 'lecturer', email: 'lecturer@fosco.edu', firstName: 'Kojo', lastName: 'Antwi', title: 'Mr.', staffType: 'lecturer', department: 'Science' },
    { role: 'hod', email: 'hod.science@fosco.edu', firstName: 'Isaac', lastName: 'Ofori', title: 'Mr.', staffType: 'lecturer', department: 'Science' },
    { role: 'quality_assurance', email: 'qa@fosco.edu', firstName: 'Gifty', lastName: 'Amponsah', title: 'Mrs.', staffType: 'administrator' },
    { role: 'sts', email: 'sts@fosco.edu', firstName: 'Samuel', lastName: 'Darko', title: 'Mr.', staffType: 'lecturer' },
    { role: 'student_affairs', email: 'studentaffairs@fosco.edu', firstName: 'Abena', lastName: 'Kyei', title: 'Mrs.', staffType: 'administrator' },
    { role: 'counsellor', email: 'counselling@fosco.edu', firstName: 'Esi', lastName: 'Nyarko', title: 'Ms.', staffType: 'administrator' },
    { role: 'hall_master', email: 'hall@fosco.edu', firstName: 'Kofi', lastName: 'Appiah', title: 'Mr.', staffType: 'lecturer' },
    { role: 'src', email: 'src@fosco.edu', firstName: 'Nana', lastName: 'Agyeman', title: 'Mr.', staffType: 'administrator' },
    { role: 'procurement', email: 'procurement@fosco.edu', firstName: 'Joseph', lastName: 'Tetteh', title: 'Mr.', staffType: 'administrator' },
    { role: 'stores', email: 'stores@fosco.edu', firstName: 'Akua', lastName: 'Sarpong', title: 'Mrs.', staffType: 'administrator' },
    { role: 'maintenance', email: 'maintenance@fosco.edu', firstName: 'Kwesi', lastName: 'Mensah', title: 'Mr.', staffType: 'administrator' },
    { role: 'estate', email: 'estate@fosco.edu', firstName: 'Daniel', lastName: 'Owusu-Ansah', title: 'Mr.', staffType: 'administrator' },
    { role: 'transport', email: 'transport@fosco.edu', firstName: 'Emmanuel', lastName: 'Quaye', title: 'Mr.', staffType: 'administrator' },
    { role: 'librarian', email: 'library@fosco.edu', firstName: 'Mercy', lastName: 'Boadu', title: 'Mrs.', staffType: 'administrator' },
    { role: 'secretary', email: 'secretary@fosco.edu', firstName: 'Patience', lastName: 'Antwi', title: 'Mrs.', staffType: 'administrator' },
    { role: 'auditor', email: 'audit@fosco.edu', firstName: 'Francis', lastName: 'Asante', title: 'Mr.', staffType: 'administrator' }
  ];

  const adminRecords = [];
  for (const seed of adminSeeds) {
    const isLecturer = seed.staffType !== 'administrator';
    const createData = {
      collegeId: college.code,
      userType: 'admin',
      email: seed.email,
      passwordHash: adminPass,
      firstName: seed.firstName,
      lastName: seed.lastName,
      title: seed.title,
      department: seed.department,
      roles: [seed.role],
      activeRole: seed.role,
      mainRole: seed.role,
      staffType: seed.staffType,
      isLecturer,
      settings: {
        ...(seed.settings || {}),
        personalEmail: seed.email,
        passwordSetupRequired: true,
        firstLoginCompleted: false
      }
    };
    const updateData = {
      collegeId: college.code,
      userType: 'admin',
      email: seed.email,
      firstName: seed.firstName,
      lastName: seed.lastName,
      title: seed.title,
      ...(seed.department ? { department: seed.department } : {}),
      roles: [seed.role],
      activeRole: seed.role,
      mainRole: seed.role,
      staffType: seed.staffType,
      isLecturer
    };
    const adminRecord = await prisma.admin.upsert({
      where: { collegeId_email: { collegeId: college.code, email: seed.email } },
      update: updateData,
      create: createData
    });
    adminRecords.push(adminRecord);
  }

  // Sample teaching for the seeded lecturer, so Adboard's Lectures section has something to show.
  const sampleLecturer = 'Mr. Kojo Antwi';
  if (!(await prisma.courseAllocation.findFirst({ where: { collegeId: college.code, lecturer: sampleLecturer } }))) {
    await prisma.courseAllocation.createMany({
      data: [
        { collegeId: college.code, department: 'Science', courseCode: 'EBS 211', courseTitle: 'Teaching Integrated Science', lecturer: sampleLecturer, level: '200', semester: 'First', creditHours: 3, academicYear: '2026/2027', status: 'Confirmed' },
        { collegeId: college.code, department: 'Science', courseCode: 'EBS 312', courseTitle: 'Physics for Basic Schools', lecturer: sampleLecturer, level: '300', semester: 'First', creditHours: 2, academicYear: '2026/2027', status: 'Proposed' }
      ]
    });
    await prisma.timetableSlot.createMany({
      data: [
        { collegeId: college.code, courseCode: 'EBS 211', courseTitle: 'Teaching Integrated Science', lecturer: sampleLecturer, level: '200', semester: 'First', day: 'Monday', startTime: '08:00', endTime: '10:00', venue: 'Science Block 2', status: 'Scheduled' },
        { collegeId: college.code, courseCode: 'EBS 312', courseTitle: 'Physics for Basic Schools', lecturer: sampleLecturer, level: '300', semester: 'First', day: 'Wednesday', startTime: '13:00', endTime: '15:00', venue: 'Science Lab', status: 'Scheduled' }
      ]
    });
  }

  const admin =
    adminRecords.find((record) => record.activeRole === 'it_office') ||
    adminRecords[0];

  const student = await prisma.student.upsert({
    where: { collegeId_email: { collegeId: college.code, email: seededStudentEmail } },
    update: {
      collegeId: college.code,
      email: seededStudentEmail,
      phone: seededStudentPhone,
      firstName: 'Kwabena Boateng',
      lastName: 'Adjei',
      level: '100',
      department: 'Science',
      hall: 'Aboabo',
      program: 'Primary Education',
      indexNo: seededStudentIndexNo,
      applicationNumber: seededStudentApplicationNumber,
      admissionStatus: 'admitted',
      status: 'active'
    },
    create: {
      collegeId: college.code,
      userType: 'student',
      email: seededStudentEmail,
      passwordHash: studentPass,
      phone: seededStudentPhone,
      firstName: 'Kwabena Boateng',
      lastName: 'Adjei',
      level: '100',
      department: 'Science',
      hall: 'Aboabo',
      program: 'Primary Education',
      indexNo: seededStudentIndexNo,
      applicationNumber: seededStudentApplicationNumber,
      admissionStatus: 'admitted',
      status: 'active',
      settings: {
        personalEmail: seededStudentEmail,
        personalPhone: seededStudentPhone,
        passwordSetupRequired: true,
        firstLoginCompleted: false
      }
    }
  });

  const collegeId = college.code;
  const studentId = student.id;
  const adminId = admin.id;
  const seededStudents = await prisma.student.findMany({
    where: { collegeId },
    select: { id: true }
  });

  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  const announcements = [
    {
      title: 'Semester reopening timetable',
      summary: 'Updated reopening schedule for second semester.',
      audience: 'All students',
      status: 'published',
      pinned: true,
      views: 482,
      reads: 391,
      createdAt: fiveDaysAgo,
      publishedAt: fiveDaysAgo,
      lastEditedAt: fiveDaysAgo,
      edits: 2
    },
    {
      title: 'Library access update',
      summary: 'Extended evening hours for exam preparation week.',
      audience: 'All students',
      status: 'published',
      pinned: false,
      views: 210,
      reads: 178,
      createdAt: twoDaysAgo,
      publishedAt: twoDaysAgo,
      lastEditedAt: twoDaysAgo,
      edits: 1
    },
    {
      title: 'Department orientation and course advisory',
      summary: 'All level 100 students should report to the main auditorium by 9:00 AM on Tuesday.',
      audience: 'All students',
      status: 'published',
      pinned: false,
      views: 265,
      reads: 220,
      createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      publishedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      lastEditedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      edits: 1
    },
    {
      title: 'Mid-semester examination registration',
      summary: 'Complete registration before Friday to avoid system lock during assessment week.',
      audience: 'All students',
      status: 'published',
      pinned: false,
      views: 318,
      reads: 286,
      createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      publishedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      lastEditedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      edits: 2
    },
    {
      title: 'Practicum placement briefing',
      summary: 'Final year students are to attend a briefing on placement logistics and supervision.',
      audience: 'All students',
      status: 'published',
      pinned: true,
      views: 192,
      reads: 161,
      createdAt: new Date(now.getTime() - 36 * 60 * 60 * 1000),
      publishedAt: new Date(now.getTime() - 36 * 60 * 60 * 1000),
      lastEditedAt: new Date(now.getTime() - 36 * 60 * 60 * 1000),
      edits: 0
    },
    {
      title: 'Network maintenance notice',
      summary: 'Campus internet may be intermittent tonight from 10:00 PM to 1:00 AM.',
      audience: 'All students',
      status: 'published',
      pinned: false,
      views: 144,
      reads: 130,
      createdAt: new Date(now.getTime() - 20 * 60 * 60 * 1000),
      publishedAt: new Date(now.getTime() - 20 * 60 * 60 * 1000),
      lastEditedAt: new Date(now.getTime() - 20 * 60 * 60 * 1000),
      edits: 0
    },
    {
      title: 'Academic counselling week',
      summary: 'Counselling slots are open for students needing support with study planning and workload.',
      audience: 'All students',
      status: 'published',
      pinned: false,
      views: 126,
      reads: 101,
      createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      publishedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      lastEditedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      edits: 0
    },
    {
      title: 'Accounts office cut-off notice',
      summary: 'Payments must be logged before the close of week 3.',
      audience: 'All staff',
      status: 'scheduled',
      pinned: false,
      views: 0,
      reads: 0,
      createdAt: now,
      scheduleAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
      lastEditedAt: now,
      edits: 0
    }
  ];

  for (const item of announcements) {
    await upsertBy(prisma.announcement, { collegeId, title: item.title }, { collegeId, ...item });
  }

  const tickets = [
    {
      subject: 'Hostel maintenance request',
      message: 'Ceiling fan in room 12B needs replacement.',
      category: 'Maintenance',
      status: 'open',
      priority: 'Medium',
      assignedTo: 'Estates Office'
    },
    {
      subject: 'Course registration issue',
      message: 'Unable to register course on the portal.',
      category: 'Academics',
      status: 'in_progress',
      priority: 'High',
      assignedTo: 'Registry'
    }
  ];

  for (const ticket of tickets) {
    await upsertBy(
      prisma.ticket,
      { collegeId, subject: ticket.subject, sender: studentId },
      { collegeId, sender: studentId, ...ticket }
    );
  }

  await prisma.feeAccount.upsert({
    where: { collegeId_studentId: { collegeId, studentId } },
    update: {
      totalAmount: 5430,
      paidAmount: 3200,
      balance: 2230,
      status: 'Paying',
      dueDate: '30 Sep 2026',
      currency: 'GHS',
      breakdown: [
        { name: 'School Fees', amount: 3200, paid: 2000 },
        { name: 'Internet User Fees', amount: 350, paid: 200 },
        { name: 'SRC Labour fees', amount: 120, paid: 0 },
        { name: 'Health fund', amount: 160, paid: 100 },
        { name: 'Graduation Fees', amount: 600, paid: 400 }
      ],
      paymentHistory: [
        {
          amount: 1200,
          method: 'Bank',
          channel: 'bank',
          status: 'completed',
          reference: 'COLPORT_DEMO_2026_01',
          createdAt: fiveDaysAgo
        },
        {
          amount: 2000,
          method: 'MoMo',
          channel: 'mobile_money',
          status: 'completed',
          reference: 'COLPORT_DEMO_2026_02',
          createdAt: twoDaysAgo
        }
      ]
    },
    create: {
      collegeId,
      studentId,
      totalAmount: 5430,
      paidAmount: 3200,
      balance: 2230,
      status: 'Paying',
      dueDate: '30 Sep 2026',
      currency: 'GHS',
      breakdown: [
        { name: 'School Fees', amount: 3200, paid: 2000 },
        { name: 'Internet User Fees', amount: 350, paid: 200 },
        { name: 'SRC Labour fees', amount: 120, paid: 0 },
        { name: 'Health fund', amount: 160, paid: 100 },
        { name: 'Graduation Fees', amount: 600, paid: 400 }
      ],
      paymentHistory: [
        {
          amount: 1200,
          method: 'Bank',
          channel: 'bank',
          status: 'completed',
          reference: 'COLPORT_DEMO_2026_01',
          createdAt: fiveDaysAgo
        },
        {
          amount: 2000,
          method: 'MoMo',
          channel: 'mobile_money',
          status: 'completed',
          reference: 'COLPORT_DEMO_2026_02',
          createdAt: twoDaysAgo
        }
      ]
    }
  });

  await prisma.payment.upsert({
    where: { reference: 'COLPORT_DEMO_2026_01' },
    update: {
      collegeId,
      studentId,
      invoiceId: 'INV-2026-01',
      amount: 1200,
      status: 'success',
      channel: 'bank',
      paidAt: fiveDaysAgo
    },
    create: {
      collegeId,
      studentId,
      invoiceId: 'INV-2026-01',
      amount: 1200,
      reference: 'COLPORT_DEMO_2026_01',
      status: 'success',
      channel: 'bank',
      paidAt: fiveDaysAgo
    }
  });

  await prisma.payment.upsert({
    where: { reference: 'COLPORT_DEMO_2026_02' },
    update: {
      collegeId,
      studentId,
      invoiceId: 'INV-2026-02',
      amount: 2000,
      status: 'success',
      channel: 'mobile_money',
      paidAt: twoDaysAgo
    },
    create: {
      collegeId,
      studentId,
      invoiceId: 'INV-2026-02',
      amount: 2000,
      reference: 'COLPORT_DEMO_2026_02',
      status: 'success',
      channel: 'mobile_money',
      paidAt: twoDaysAgo
    }
  });

  const groupThread = await upsertBy(prisma.chatThread, { collegeId, name: 'Level 200 Class' }, {
    collegeId,
    name: 'Level 200 Class',
    type: 'group',
    participants: [studentId, adminId],
    lastMessage: { text: 'Reminder: assignment due Friday.', createdAt: twoDaysAgo },
    unreadCount: 2
  });

  const advisorThread = await upsertBy(prisma.chatThread, { collegeId, name: 'Academic Advisor' }, {
    collegeId,
    name: 'Academic Advisor',
    type: 'direct',
    participants: [studentId, adminId],
    lastMessage: { text: 'Please share your updated timetable.', createdAt: now },
    unreadCount: 1
  });

  await prisma.chatMessage.deleteMany({ where: { collegeId, threadId: groupThread.id } });
  await prisma.chatMessage.createMany({
    data: [
      {
        collegeId,
        threadId: groupThread.id,
        senderId: adminId,
        text: 'Reminder: assignment due Friday.',
        createdAt: twoDaysAgo,
        updatedAt: twoDaysAgo
      },
      {
        collegeId,
        threadId: groupThread.id,
        senderId: studentId,
        text: 'Got it, thanks.',
        createdAt: twoDaysAgo,
        updatedAt: twoDaysAgo
      }
    ]
  });

  await prisma.chatMessage.deleteMany({ where: { collegeId, threadId: advisorThread.id } });
  await prisma.chatMessage.createMany({
    data: [
      {
        collegeId,
        threadId: advisorThread.id,
        senderId: adminId,
        text: 'Please share your updated timetable.',
        createdAt: now,
        updatedAt: now
      }
    ]
  });

  await upsertBy(prisma.notification, { collegeId, userId: studentId, title: 'Fees reminder' }, {
    collegeId,
    userId: studentId,
    title: 'Fees reminder',
    message: 'Balance of GHS 2,230 is due by 30 Sep 2026.',
    type: 'fees',
    read: false
  });

  await upsertBy(prisma.notification, { collegeId, userId: adminId, title: 'New ticket submitted' }, {
    collegeId,
    userId: adminId,
    title: 'New ticket submitted',
    message: 'Course registration issue submitted by student.',
    type: 'tickets',
    read: false
  });

  const feeItems = [
    { name: 'Tuition', amount: 3200, category: 'Core', appliesTo: 'All levels', status: 'Active' },
    { name: 'ICT Support', amount: 350, category: 'Service', appliesTo: 'All levels', status: 'Active' },
    { name: 'Health Fund', amount: 160, category: 'Service', appliesTo: 'All levels', status: 'Active' }
  ];
  for (const item of feeItems) {
    await upsertBy(prisma.feeItem, { collegeId, name: item.name }, { collegeId, ...item });
  }

  await upsertBy(prisma.approvalRequest, { collegeId, title: 'ICT Lab upgrade' }, {
    collegeId,
    department: 'IT Office',
    title: 'ICT Lab upgrade',
    amount: 12000,
    requestedBy: 'IT Office',
    status: 'Pending',
    date: now.toISOString().slice(0, 10)
  });

  await upsertBy(prisma.reconciliationEntry, { collegeId, source: 'Bank' }, {
    collegeId,
    source: 'Bank',
    statementTotal: 45000,
    systemTotal: 44750,
    variance: 250,
    status: 'Investigating',
    date: now.toISOString().slice(0, 10)
  });

  await upsertBy(prisma.itRequest, { collegeId, title: 'Wi-Fi coverage audit' }, {
    collegeId,
    title: 'Wi-Fi coverage audit',
    priority: 'High',
    status: 'Open',
    owner: 'IT Desk'
  });

  await upsertBy(prisma.itDeployment, { collegeId, name: 'Howfar v1.2' }, {
    collegeId,
    name: 'Howfar v1.2',
    environment: 'Staging',
    status: 'In review'
  });

  await upsertBy(prisma.systemAccess, { collegeId, userId: adminId }, {
    collegeId,
    userId: adminId,
    name: `${admin.firstName} ${admin.lastName}`,
    role: admin.activeRole,
    access: 'Admin'
  });

  await upsertBy(prisma.systemIntegration, { collegeId, name: 'Paystack' }, {
    collegeId,
    name: 'Paystack',
    status: 'Online',
    owner: 'Finance Office'
  });

  await upsertBy(prisma.systemBackup, { collegeId, name: 'Daily DB Backup' }, {
    collegeId,
    name: 'Daily DB Backup',
    frequency: 'Daily',
    nextRun: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
  });

  await upsertBy(prisma.admissionIntake, { collegeId, programme: 'Basic Education' }, {
    collegeId,
    programme: 'Basic Education',
    applicants: 420,
    accepted: 260,
    status: 'Open'
  });

  await prisma.admissionApplication.upsert({
    where: { collegeId_applicationNumber: { collegeId, applicationNumber: 'ADM-2026-001' } },
    update: {
      firstName: 'Ama',
      lastName: 'Boadu',
      programmeCategory: 'Primary Education',
      programme: 'Basic Education',
      email: 'ama.boadu@example.com',
      phone: '0244000000',
      residence: 'Cape Coast',
      parentName: 'Yaw Boadu',
      parentPhone: '0200000000',
      paymentMethod: 'mobile_money',
      paymentStatus: 'pending',
      status: 'in_progress'
    },
    create: {
      collegeId,
      applicationNumber: 'ADM-2026-001',
      firstName: 'Ama',
      lastName: 'Boadu',
      programmeCategory: 'Primary Education',
      programme: 'Basic Education',
      email: 'ama.boadu@example.com',
      phone: '0244000000',
      residence: 'Cape Coast',
      parentName: 'Yaw Boadu',
      parentPhone: '0200000000',
      paymentMethod: 'mobile_money',
      paymentStatus: 'pending',
      status: 'in_progress'
    }
  });

  await upsertBy(prisma.committeeReport, { collegeId, name: 'Finance Committee' }, {
    collegeId,
    name: 'Finance Committee',
    report: 'Quarterly budget review completed. Awaiting approval.',
    status: 'Open'
  });

  const academicScheduleItems = [
    {
      kind: 'lecture',
      subject: 'CSC 401',
      courseCode: 'CSC 401',
      courseTitle: 'Data Structures and Algorithmic Problem Solving for Education Systems',
      timeRange: '09:00 - 11:00',
      duration: '2hrs',
      location: 'SLT 1',
      instructor: 'Dr. Mensah',
      day: 'Monday',
      status: 'upcoming'
    },
    {
      kind: 'lecture',
      subject: 'EDU 214',
      courseCode: 'EDU 214',
      courseTitle: 'Instructional Practice and Classroom Assessment Strategies',
      timeRange: '11:30 - 13:00',
      duration: '1h 30m',
      location: 'Block B - 04',
      instructor: 'Mrs. Ofori',
      day: 'Tuesday',
      status: 'upcoming'
    },
    {
      kind: 'lecture',
      subject: 'MTH 203',
      courseCode: 'MTH 203',
      courseTitle: 'Quantitative Reasoning for Teacher Preparation',
      timeRange: '08:00 - 09:30',
      duration: '1h 30m',
      location: 'Math Lab',
      instructor: 'Mr. Frimpong',
      day: 'Wednesday',
      status: 'upcoming'
    },
    {
      kind: 'lecture',
      subject: 'GST 101',
      courseCode: 'GST 101',
      courseTitle: 'Communication Skills and Academic Literacy',
      timeRange: '14:00 - 16:00',
      duration: '2hrs',
      location: 'Auditorium 2',
      instructor: 'Dr. Asare',
      day: 'Thursday',
      status: 'upcoming'
    },
    {
      kind: 'lecture',
      subject: 'SCI 120',
      courseCode: 'SCI 120',
      courseTitle: 'Foundations of Integrated Science for Basic Schools',
      timeRange: '10:00 - 12:00',
      duration: '2hrs',
      location: 'Science Lab 3',
      instructor: 'Ms. Nyarko',
      day: 'Friday',
      status: 'upcoming'
    },
    {
      kind: 'study',
      subject: 'Study Session',
      timeRange: '19:00 - 21:00',
      duration: '2hrs',
      location: 'Library',
      priority: 'medium',
      type: 'self-study',
      status: 'upcoming'
    },
    {
      kind: 'study',
      subject: 'Study Session - EDU 214',
      timeRange: '17:30 - 19:00',
      duration: '1h 30m',
      location: 'Tutorial Room 6',
      priority: 'high',
      type: 'group-study',
      status: 'upcoming'
    },
    {
      kind: 'study',
      subject: 'Revision Clinic for Quantitative Reasoning and Problem Solving',
      timeRange: '06:30 - 08:00',
      duration: '1h 30m',
      location: 'Math Lab',
      priority: 'high',
      type: 'group-study',
      status: 'upcoming'
    },
    {
      kind: 'study',
      subject: 'Reflection and Portfolio Preparation for Teaching Practicum',
      timeRange: '20:00 - 21:30',
      duration: '1h 30m',
      location: 'Hostel Reading Area',
      priority: 'medium',
      type: 'self-study',
      status: 'upcoming'
    }
  ];

  for (const seededStudent of seededStudents) {
    for (const item of academicScheduleItems) {
      await upsertBy(prisma.academicSchedule, { collegeId, studentId: seededStudent.id, subject: item.subject }, {
        collegeId,
        studentId: seededStudent.id,
        ...item
      });
    }
  }


  await upsertBy(prisma.libraryStats, { collegeId, studentId }, {
    collegeId,
    studentId,
    borrowedBooks: 2,
    dueBooks: 1,
    readingHours: 5,
    onlineAccess: true
  });

  console.log('Seed complete');
  await closeAllConnections();
};

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
