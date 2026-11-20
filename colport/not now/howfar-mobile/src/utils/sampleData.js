export const sampleOverview = {
  feeStatus: 'Paying',
  balance: 1240,
  announcements: 3,
  upcoming: 2
};

export const sampleFeeSummary = {
  totalAmount: 5430,
  paidAmount: 3200,
  balance: 2230,
  dueDate: '30 Sep 2026'
};

export const sampleAnnouncements = [
  {
    _id: 'ann-demo-1',
    title: 'Semester reopening timetable',
    summary: 'Updated reopening schedule for second semester.',
    audience: 'All students',
    createdAt: '2026-01-18T09:30:00Z'
  },
  {
    _id: 'ann-demo-2',
    title: 'Library access update',
    summary: 'Extended evening hours for exam preparation week.',
    audience: 'All students',
    createdAt: '2026-01-20T14:00:00Z'
  },
  {
    _id: 'ann-demo-3',
    title: 'Sports and wellness week',
    summary: 'Join wellness sessions and inter-hall games next week.',
    audience: 'Sports Directorate',
    createdAt: '2026-01-22T08:15:00Z'
  }
];

export const sampleTickets = [
  {
    _id: 'ticket-demo-1',
    subject: 'Hostel maintenance request',
    message: 'Ceiling fan in room 12B needs replacement.',
    status: 'open',
    assignedTo: 'Estates Office',
    category: 'Maintenance'
  },
  {
    _id: 'ticket-demo-2',
    subject: 'Course registration issue',
    message: 'Unable to register EDU 214 on the portal.',
    status: 'in_progress',
    assignedTo: 'Registry',
    category: 'Academics'
  }
];

export const sampleThreads = [
  {
    _id: 'thread-demo-1',
    name: 'Level 200 Class',
    lastMessage: { text: 'Reminder: assignment due Friday.' }
  },
  {
    _id: 'thread-demo-2',
    name: 'Academic Advisor',
    lastMessage: { text: 'Please share your updated timetable.' }
  }
];
