// Dashboard-related route configurations
export const dashboardRoutes = {
  // Main dashboard
  dashboard: '/dashboard',
  
  // Announcements
  announcements: {
    list: '/announcements',
    detail: '/announcements/:id',
    create: '/announcements/create',
    categories: '/announcements/categories'
  },
  
  // Fees
  fees: {
    list: '/fees',
    overview: '/fees/overview',
    pay: '/fees/pay',
    history: '/fees/history',
    breakdown: '/fees/breakdown',
    receipts: '/fees/receipts'
  },
  
  // Academics
  academics: {
    overview: '/academics',
    schedule: '/academics/schedule',
    grades: '/academics/grades',
    courses: '/academics/courses',
    courseDetail: '/academics/courses/:id',
    assignments: '/academics/assignments',
    materials: '/academics/materials'
  },
  
  // Portal
  portal: {
    ucc: '/portal/ucc',
    embedded: '/portal/embedded',
    quickLinks: '/portal/quick-links'
  },
  
  // Resources (Sharether & others)
  resources: {
    list: '/resources',
    sharether: '/resources/sharether',
    pastQuestions: '/resources/past-questions',
    articles: '/resources/articles',
    library: '/resources/library'
  },
  
  // User
  user: {
    account: '/my-account',
    profile: '/profile',
    settings: '/settings'
  }
};

// Helper function to navigate to specific pages
export const navigateTo = {
  announcements: (id) => `/announcements${id ? `/${id}` : ''}`,
  feesPayment: (type = 'general') => `/fees/pay/${type}`,
  courseDetail: (courseCode) => `/academics/courses/${courseCode}`,
  sharether: () => '/resources/sharether',
  uccPortal: () => '/portal/ucc'
};
