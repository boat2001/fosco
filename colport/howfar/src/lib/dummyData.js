// src/Utils/dummyData.js

// Colleges Database
export const colleges = {
  fosco: {
    id: 'fosco',
    name: 'Fosco College of Education',
    shortName: 'FSCE',
    motto: 'Knowledge and Excellence',
    logo: '/colleges/fosco-logo.png',
    type: 'College of Education',
    founded: '1965',
    city: 'Foso',
    country: 'Ghana',
    website: 'https://foscocollege.edu.gh',
    contactEmail: 'info@foscocollege.edu.gh',
    phone: '+233 3520 22345',
    address: 'Foso, Central Region, Ghana',
    students: '3,500',
    faculty: '250',
    staff: '150',
    programs: '2',
    departments: '7',
    campuses: '1',
    colors: {
      primary: '#003366',
      secondary: '#FF9900',
      accent: '#6699CC'
    }
  },
  knust: {
    id: 'knust',
    name: 'Kwame Nkrumah University of Science and Technology',
    shortName: 'KNUST',
    motto: 'Nyansapo (Wisdom Knot)',
    logo: '/colleges/knust-logo.png',
    type: 'Public University',
    founded: '1952',
    city: 'Kumasi',
    country: 'Ghana',
    website: 'https://knust.edu.gh',
    contactEmail: 'info@knust.edu.gh',
    phone: '+233 3220 60000',
    address: 'Kumasi, Ashanti Region, Ghana',
    students: '85,000',
    faculty: '3,200',
    staff: '5,000',
    programs: '350',
    departments: '68',
    campuses: '5',
    colors: {
      primary: '#800000',
      secondary: '#FFD700',
      accent: '#F5F5DC'
    }
  },
  legon: {
    id: 'legon',
    name: 'University of Ghana',
    shortName: 'Legon',
    motto: 'Integri Procedamus',
    logo: '/colleges/legon-logo.png',
    type: 'Public University',
    founded: '1948',
    city: 'Accra',
    country: 'Ghana',
    website: 'https://ug.edu.gh',
    contactEmail: 'info@ug.edu.gh',
    phone: '+233 302 213850',
    address: 'Legon, Accra, Ghana',
    students: '40,000',
    faculty: '2,800',
    staff: '4,200',
    programs: '280',
    departments: '52',
    campuses: '3',
    colors: {
      primary: '#0033A0',
      secondary: '#FF0000',
      accent: '#FFFFFF'
    }
  },
  ucc: {
    id: 'ucc',
    name: 'University of Cape Coast',
    shortName: 'UCC',
    motto: 'Veritas Nobis Lumen',
    logo: '/colleges/ucc-logo.png',
    type: 'Public University',
    founded: '1962',
    city: 'Cape Coast',
    country: 'Ghana',
    website: 'https://ucc.edu.gh',
    contactEmail: 'info@ucc.edu.gh',
    phone: '+233 3321 32480',
    address: 'Cape Coast, Central Region, Ghana',
    students: '70,000',
    faculty: '2,500',
    staff: '3,800',
    programs: '300',
    departments: '60',
    campuses: '4',
    colors: {
      primary: '#005A31',
      secondary: '#FFD700',
      accent: '#FFFFFF'
    }
  },
  uew: {
    id: 'uew',
    name: 'University of Education, Winneba',
    shortName: 'UEW',
    motto: 'Education for Service',
    logo: '/colleges/uew-logo.png',
    type: 'Public University',
    founded: '1992',
    city: 'Winneba',
    country: 'Ghana',
    website: 'https://uew.edu.gh',
    contactEmail: 'info@uew.edu.gh',
    phone: '+233 3323 22133',
    address: 'Winneba, Central Region, Ghana',
    students: '65,000',
    faculty: '2,200',
    staff: '3,500',
    programs: '180',
    departments: '45',
    campuses: '3',
    colors: {
      primary: '#0055A4',
      secondary: '#EF4135',
      accent: '#FFFFFF'
    }
  }
};

// Role Titles (already in your Utils, but enhanced)
export const rolesTitles = {
  admin: 'Administrator',
  student: 'Student',
  lecturer: 'Lecturer',
  course_rep: 'Course Representative',
  hall_exec: 'Hall Executive',
  dept_exec: 'Department Executive',
  src_rep: 'SRC Representative',
  denom_leader: 'Denomination Leader',
  finance_officer: 'Finance Officer',
  librarian: 'Librarian',
  registrar: 'Registrar',
  dean: 'Dean',
  hod: 'Head of Department'
};

// Role Descriptions
export const roleDescriptions = {
  admin: 'Full system access with administrative privileges',
  student: 'Regular student with access to academic resources',
  lecturer: 'Teaching staff with course management capabilities',
  course_rep: 'Student representative for a specific course',
  hall_exec: 'Student leader responsible for hall/hostel affairs',
  dept_exec: 'Student leader representing a department',
  src_rep: 'Student Representative Council member',
  denom_leader: 'Religious group leader on campus',
  finance_officer: 'Handles financial transactions and fees',
  librarian: 'Manages library resources and services',
  registrar: 'Academic records and registration management',
  dean: 'Faculty dean with academic oversight',
  hod: 'Head of an academic department'
};

// Dummy Users Database
export const dummyUsers = {
  // Administrator User
  admin_user: {
    id: 'user_001',
    username: 'admin_john',
    email: 'john.doe@howfar.edu.gh',
    fullName: 'John Doe',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+233 54 123 4567',
    studentId: null,
    staffId: 'STAFF-2023-001',
    gender: 'Male',
    dateOfBirth: '1985-06-15',
    collegeId: 'fosco',
    mainRole: 'admin',
    activeRole: 'admin',
    isLecturer: true,
    createdAt: '2023-01-15T08:30:00Z',
    lastLogin: '2024-01-10T14:25:00Z',
    status: 'active',
    profileImage: '/profiles/admin-john.jpg',
    bio: 'System administrator with 5+ years of experience in educational technology.',
    department: 'ICT Department',
    position: 'IT Administrator',
    leadershipPositions: [],
    leadershipRoles: ['admin'],
    permissions: ['all'],
    settings: {
      theme: 'light',
      notifications: true,
      twoFactorAuth: true,
      language: 'en'
    }
  },

  // Student User
  student_user: {
    id: 'user_002',
    username: 'kwabena_student',
    email: 'kwabena.boateng@howfar.edu.gh',
    fullName: 'Kwabena Boateng',
    firstName: 'Kwame',
    lastName: 'Boateng',
    phone: '+233 55 234 5678',
    studentId: 'STU-2022-0456',
    staffId: null,
    gender: 'Male',
    dateOfBirth: '2001-03-22',
    collegeId: 'fosco',
    mainRole: 'student',
    activeRole: 'student',
    isLecturer: false,
    createdAt: '2022-09-01T09:15:00Z',
    lastLogin: '2024-01-09T10:30:00Z',
    status: 'active',
    profileImage: '/profiles/kwame-student.jpg',
    bio: 'Final year Primary Education student. Passionate about education technology.',
    program: 'Primary Education',
    department: 'Maths & ICT',
    year: 'Level 400',
    semester: 'Second Semester',
    cgpa: 3.6,
    leadershipPositions: [
      {
        position: 'Course Representative',
        scope: 'Mathematics Department',
        startDate: '2023-09-01',
        endDate: '2024-06-30'
      }
    ],
    leadershipRoles: ['course_rep'],
    permissions: ['view_grades', 'pay_fees', 'access_library', 'join_chats'],
    settings: {
      theme: 'light',
      notifications: true,
      twoFactorAuth: false,
      language: 'en'
    }
  },

  // Lecturer User
  lecturer_user: {
    id: 'user_003',
    username: 'dr_akua',
    email: 'akua.mensah@howfar.edu.gh',
    fullName: 'Dr. Akua Mensah',
    firstName: 'Akua',
    lastName: 'Mensah',
    phone: '+233 24 345 6789',
    studentId: null,
    staffId: 'STAFF-2018-034',
    gender: 'Female',
    dateOfBirth: '1980-11-10',
    collegeId: 'fosco',
    mainRole: 'lecturer',
    activeRole: 'lecturer',
    isLecturer: true,
    createdAt: '2018-08-20T10:00:00Z',
    lastLogin: '2024-01-08T16:45:00Z',
    status: 'active',
    profileImage: '/profiles/dr-akua.jpg',
    bio: 'Senior Lecturer in Computer Science. PhD in Educational Technology from KNUST.',
    department: 'Computer Science',
    position: 'Senior Lecturer',
    qualifications: ['PhD Computer Science', 'MSc Information Technology', 'BSc Computer Science'],
    courses: ['CSC 401', 'CSC 402', 'EDT 301'],
    office: 'Block B, Room 205',
    officeHours: 'Mon-Wed: 10am-12pm, Thu: 2pm-4pm',
    leadershipPositions: [
      {
        position: 'Head of Department',
        scope: 'Computer Science',
        startDate: '2022-01-15',
        endDate: '2025-01-15'
      }
    ],
    leadershipRoles: ['hod'],
    permissions: ['manage_courses', 'grade_students', 'upload_materials', 'schedule_classes'],
    settings: {
      theme: 'dark',
      notifications: true,
      twoFactorAuth: true,
      language: 'en'
    }
  },

  // SRC Representative User
  src_user: {
    id: 'user_004',
    username: 'src_ama',
    email: 'ama.ansah@howfar.edu.gh',
    fullName: 'Ama Ansah',
    firstName: 'Ama',
    lastName: 'Ansah',
    phone: '+233 50 456 7890',
    studentId: 'STU-2021-0789',
    staffId: null,
    gender: 'Female',
    dateOfBirth: '2000-07-30',
    collegeId: 'fosco',
    mainRole: 'student',
    activeRole: 'src_rep',
    isLecturer: false,
    createdAt: '2021-09-05T11:20:00Z',
    lastLogin: '2024-01-07T13:15:00Z',
    status: 'active',
    profileImage: '/profiles/ama-src.jpg',
    bio: 'SRC President. Level 300 Political Science student. Advocate for student welfare.',
    program: 'B.A Political Science',
    department: 'Political Science',
    year: 'Level 300',
    semester: 'First Semester',
    cgpa: 3.8,
    leadershipPositions: [
      {
        position: 'SRC President',
        scope: 'College-wide',
        startDate: '2023-09-01',
        endDate: '2024-08-31'
      },
      {
        position: 'Hall Executive',
        scope: 'Atlantic Hall',
        startDate: '2022-09-01',
        endDate: '2023-08-31'
      }
    ],
    leadershipRoles: ['src_rep', 'hall_exec'],
    permissions: ['view_all_reports', 'make_announcements', 'organize_events', 'student_feedback'],
    settings: {
      theme: 'light',
      notifications: true,
      twoFactorAuth: true,
      language: 'en'
    }
  },

  // Finance Officer User
  finance_user: {
    id: 'user_005',
    username: 'finance_kofi',
    email: 'kofi.agyeman@howfar.edu.gh',
    fullName: 'Kofi Agyeman',
    firstName: 'Kofi',
    lastName: 'Agyeman',
    phone: '+233 20 567 8901',
    studentId: null,
    staffId: 'STAFF-2020-056',
    gender: 'Male',
    dateOfBirth: '1990-04-18',
    collegeId: 'fosco',
    mainRole: 'finance_officer',
    activeRole: 'finance_officer',
    isLecturer: false,
    createdAt: '2020-03-10T14:00:00Z',
    lastLogin: '2024-01-06T09:45:00Z',
    status: 'active',
    profileImage: '/profiles/kofi-finance.jpg',
    bio: 'Finance officer with expertise in educational institution financial management.',
    department: 'Finance Department',
    position: 'Senior Finance Officer',
    qualifications: ['MSc Accounting', 'ACCA'],
    office: 'Administration Block, Room 101',
    leadershipPositions: [],
    leadershipRoles: ['finance_officer'],
    permissions: ['process_payments', 'generate_reports', 'manage_scholarships', 'issue_receipts'],
    settings: {
      theme: 'light',
      notifications: true,
      twoFactorAuth: true,
      language: 'en'
    }
  }
};

// Mock Courses Data
export const courses = {
  'CSC 401': {
    code: 'CSC 401',
    title: 'Advanced Programming',
    department: 'Computer Science',
    level: '400',
    semester: 'Second',
    credits: 3,
    lecturer: 'Dr. Akua Mensah',
    schedule: 'Mon/Wed 10:00-11:30am',
    venue: 'ICT Lab 1',
    enrolled: 45
  },
  'MAT 402': {
    code: 'MAT 402',
    title: 'Advanced Calculus',
    department: 'Mathematics',
    level: '400',
    semester: 'Second',
    credits: 3,
    lecturer: 'Prof. Samuel Osei',
    schedule: 'Tue/Thu 2:00-3:30pm',
    venue: 'Maths Block Room 305',
    enrolled: 38
  },
  'EDT 301': {
    code: 'EDT 301',
    title: 'Educational Technology',
    department: 'Education',
    level: '300',
    semester: 'First',
    credits: 2,
    lecturer: 'Dr. Akua Mensah',
    schedule: 'Fri 9:00-11:00am',
    venue: 'Lecture Hall 3',
    enrolled: 120
  },
  'POL 302': {
    code: 'POL 302',
    title: 'Political Theory',
    department: 'Political Science',
    level: '300',
    semester: 'First',
    credits: 3,
    lecturer: 'Dr. Benjamin Quartey',
    schedule: 'Mon/Wed 1:00-2:30pm',
    venue: 'Social Sciences Block',
    enrolled: 65
  }
};

// Mock Notifications Data
export const notifications = [
  {
    id: 'notif_001',
    userId: 'user_002',
    title: 'Fee Payment Reminder',
    message: 'Your semester fees are due in 7 days. Please make payment to avoid penalties.',
    type: 'fee',
    priority: 'high',
    read: false,
    timestamp: '2024-01-09T09:00:00Z',
    actionUrl: '/fees/payment'
  },
  {
    id: 'notif_002',
    userId: 'user_002',
    title: 'New Grade Posted',
    message: 'Your grades for CSC 401 have been posted. Check your academic portal.',
    type: 'academic',
    priority: 'medium',
    read: true,
    timestamp: '2024-01-08T14:30:00Z',
    actionUrl: '/academics/grades'
  },
  {
    id: 'notif_003',
    userId: 'user_002',
    title: 'Library Book Due',
    message: 'Your borrowed book "Introduction to Algorithms" is due in 2 days.',
    type: 'library',
    priority: 'medium',
    read: false,
    timestamp: '2024-01-07T11:15:00Z',
    actionUrl: '/library/my-books'
  },
  {
    id: 'notif_004',
    userId: 'user_002',
    title: 'Course Announcement',
    message: 'Dr. Akua has posted new materials for CSC 401. Check course materials.',
    type: 'course',
    priority: 'low',
    read: true,
    timestamp: '2024-01-06T16:45:00Z',
    actionUrl: '/courses/CSC-401/materials'
  },
  {
    id: 'notif_005',
    userId: 'user_002',
    title: 'SRC Meeting',
    message: 'Monthly SRC meeting scheduled for Friday, 10am at the SRC Secretariat.',
    type: 'event',
    priority: 'medium',
    read: false,
    timestamp: '2024-01-05T10:00:00Z',
    actionUrl: '/events/src-meeting-jan'
  }
];

// Mock Fees Data
export const fees = {
  'user_002': {
    academicYear: '2023/2024',
    semester: 'Second',
    totalAmount: 2500.00,
    paidAmount: 2000.00,
    balance: 500.00,
    dueDate: '2024-02-15',
    status: 'partial',
    breakdown: [
      { item: 'Tuition', amount: 1500.00 },
      { item: 'Registration', amount: 200.00 },
      { item: 'Library', amount: 150.00 },
      { item: 'ICT', amount: 300.00 },
      { item: 'Sports', amount: 100.00 },
      { item: 'SRC Dues', amount: 50.00 },
      { item: 'Medical', amount: 200.00 }
    ],
    paymentHistory: [
      { date: '2023-12-15', amount: 1000.00, method: 'Mobile Money', receipt: 'RCPT-001' },
      { date: '2024-01-05', amount: 1000.00, method: 'Bank Transfer', receipt: 'RCPT-002' }
    ]
  }
};

// Mock Events Data
export const events = [
  {
    id: 'event_001',
    title: 'Orientation for Freshmen',
    description: 'Welcome orientation for all new students',
    type: 'academic',
    date: '2024-01-15',
    time: '9:00 AM',
    venue: 'Main Auditorium',
    organizer: 'Dean of Students',
    attendees: 500,
    status: 'upcoming'
  },
  {
    id: 'event_002',
    title: 'Career Fair 2024',
    description: 'Annual career fair with top companies',
    type: 'career',
    date: '2024-02-20',
    time: '10:00 AM - 4:00 PM',
    venue: 'Sports Complex',
    organizer: 'Career Services',
    attendees: 2000,
    status: 'upcoming'
  },
  {
    id: 'event_003',
    title: 'Inter-Hall Sports Competition',
    description: 'Annual sports competition between halls',
    type: 'sports',
    date: '2024-01-25',
    time: '8:00 AM',
    venue: 'College Stadium',
    organizer: 'Sports Directorate',
    attendees: 1500,
    status: 'upcoming'
  }
];

// Helper Functions
export const getCurrentUser = (userId = 'user_002') => {
  return dummyUsers[userId] || dummyUsers.student_user;
};

export const getUserNotifications = (userId) => {
  return notifications.filter(notif => notif.userId === userId);
};

export const getUserFees = (userId) => {
  return fees[userId] || null;
};

export const getUserCourses = (userId) => {
  const user = getCurrentUser(userId);
  if (user.program) {
    // Return sample courses based on program/department
    return Object.values(courses).filter(course => 
      course.department.toLowerCase().includes(user.department?.toLowerCase() || '')
    );
  }
  return [];
};

export const getAvailableRolesForUser = (userId) => {
  const user = getCurrentUser(userId);
  const roles = new Set();
  
  // Always include main role
  if (user.mainRole) roles.add(user.mainRole);
  
  // Add leadership roles
  if (user.leadershipRoles) {
    user.leadershipRoles.forEach(role => roles.add(role));
  }
  
  // Add lecturer role if applicable
  if (user.isLecturer && !roles.has('lecturer')) {
    roles.add('lecturer');
  }
  
  // If currently in lecturer mode, ensure main role is available for switching back
  if (user.activeRole === 'lecturer' && user.mainRole) {
    roles.add(user.mainRole);
  }
  
  return Array.from(roles);
};

// Mock API Functions (for simulating backend calls)
export const mockAPI = {
  // Simulate API delay
  delay: (ms = 500) => new Promise(resolve => setTimeout(resolve, ms)),

  // Get user profile
  getUserProfile: async (userId) => {
    await mockAPI.delay(300);
    const user = getCurrentUser(userId);
    const college = colleges[user.collegeId] || colleges.fosco;
    return {
      success: true,
      data: {
        ...user,
        college
      }
    };
  },

  // Switch user role
  switchUserRole: async (userId, newRole) => {
    await mockAPI.delay(500);
    const user = getCurrentUser(userId);
    
    if (!getAvailableRolesForUser(userId).includes(newRole)) {
      return {
        success: false,
        error: 'Role not available for this user'
      };
    }
    
    // In a real app, this would update the backend
    
    return {
      success: true,
      data: {
        userId,
        newRole,
        previousRole: user.activeRole,
        timestamp: new Date().toISOString()
      }
    };
  },

  // Update user profile
  updateUserProfile: async (userId, updates) => {
    await mockAPI.delay(600);
    
    return {
      success: true,
      data: {
        userId,
        updates,
        updatedAt: new Date().toISOString()
      }
    };
  },

  // Get user notifications
  getUserNotifications: async (userId) => {
    await mockAPI.delay(200);
    return {
      success: true,
      data: getUserNotifications(userId)
    };
  },

  // Mark notification as read
  markNotificationAsRead: async (notificationId) => {
    await mockAPI.delay(150);
    
    return {
      success: true,
      data: { notificationId, read: true }
    };
  },

  // Get college information
  getCollegeInfo: async (collegeId) => {
    await mockAPI.delay(250);
    const college = colleges[collegeId] || colleges.fosco;
    
    return {
      success: true,
      data: college
    };
  }
};

// Export everything
export default {
  colleges,
  rolesTitles,
  roleDescriptions,
  dummyUsers,
  courses,
  notifications,
  fees,
  events,
  getCurrentUser,
  getUserNotifications,
  getUserFees,
  getUserCourses,
  getAvailableRolesForUser,
  mockAPI
};
