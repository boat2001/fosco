export const initialData = {
  collegeId: '',
  range: '',
  kpis: [
    { label: 'Active students', value: '0', trend: '+0%' },
    { label: 'Active admins', value: '0', trend: '+0%' },
    { label: 'Payments success', value: '0%', trend: '+0%' },
    { label: 'Avg ticket time', value: '0.0 days', trend: '+0 days' }
  ],
  paymentSplit: [
    { label: 'Successful', value: 0 },
    { label: 'Failed', value: 0 },
    { label: 'Pending', value: 0 }
  ],
  moduleUsage: [],
  activity: [
    { label: 'Mon', value: 0 },
    { label: 'Tue', value: 0 },
    { label: 'Wed', value: 0 },
    { label: 'Thu', value: 0 },
    { label: 'Fri', value: 0 },
    { label: 'Sat', value: 0 },
    { label: 'Sun', value: 0 }
  ],
  events: [],
  payments: []
};

export const defaultCollegeOptions = [
  { id: 'foso', name: 'Fosco College of Education' },
  { id: 'komenda', name: 'Komenda College of Education' },
  { id: 'ucc', name: 'University of Cape Coast' }
];

export const rangeOptions = ['Today', 'Last 7 days', 'Last 30 days', 'Last 90 days'];

export const trackedModules = [
  { key: 'auth', label: 'Authentication', product: 'core' },
  { key: 'admissions', label: 'Admissions', product: 'howfar' },
  { key: 'fees', label: 'Fees', product: 'howfar' },
  { key: 'payments', label: 'Payments', product: 'howfar' },
  { key: 'announcements', label: 'Announcements', product: 'howfar' },
  { key: 'academics', label: 'Academics', product: 'howfar' },
  { key: 'chat', label: 'Members Chat', product: 'howfar' },
  { key: 'notifications', label: 'Notifications', product: 'howfar' },
  { key: 'tickets', label: 'Feedback & Tickets', product: 'howfar' },
  { key: 'settings', label: 'Settings', product: 'core' },
  { key: 'users', label: 'Profiles', product: 'core' },
  { key: 'approvals', label: 'Approvals', product: 'adboard' },
  { key: 'staff', label: 'Staff', product: 'adboard' },
  { key: 'systems', label: 'Systems', product: 'adboard' },
  { key: 'it', label: 'IT Desk', product: 'adboard' },
  { key: 'committees', label: 'Committees', product: 'adboard' },
  { key: 'reconciliation', label: 'Reconciliation', product: 'adboard' },
  { key: 'analytics', label: 'Analytics', product: 'godview' },
  { key: 'godview', label: 'Godview', product: 'godview' }
];

export const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'success', label: 'Success' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' }
];

export const staffTypeOptions = [
  { value: 'administrator', label: 'Administrator' },
  { value: 'lecturer', label: 'Lecturer' },
  { value: 'dual', label: 'Admin + Lecturer' }
];
