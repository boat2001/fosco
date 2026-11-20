// This file contains all the dashboard data in a structured format
// You can easily replace this with API calls or context data

export const dashboardData = {
  user: {
    title: "Sir",
    firstName: "", // Add firstName field
    lastName: "Boateng",
    greeting: "Good day",
    fullName: "Boateng" // Add fullName field for backward compatibility
  },

  announcements: [
    {
      id: 1,
      source: "Assessment Officer",
      text: "Mid-Sem Quiz starts next week.",
      time: "2 mins ago",
      timestamp: "Fri, 03 Apr, 08:15",
      type: "academic",
      priority: "high",
      read: false
    },
    {
      id: 2,
      source: "Finance Officer",
      text: "Second semester fee payment deadline closes on April 12.",
      time: "1 hour ago",
      timestamp: "Fri, 03 Apr, 07:10",
      type: "financial",
      priority: "high",
      read: false
    },
    {
      id: 3,
      source: "The Principal",
      text: "The Principal wishes all students good luck on their quizzes next week.",
      time: "3 days ago",
      timestamp: "Tue, 31 Mar, 16:30",
      type: "general",
      priority: "medium",
      read: false
    },
    {
      id: 4,
      source: "Library Office",
      text: "Library extends evening study hours to 10:00pm from Monday to Friday.",
      time: "5 hours ago",
      timestamp: "Fri, 03 Apr, 03:25",
      type: "facility",
      priority: "medium",
      read: false
    },
    {
      id: 5,
      source: "Student Affairs",
      text: "SRC week registration is open. Department reps should submit team lists by Tuesday.",
      time: "Yesterday",
      timestamp: "Thu, 02 Apr, 12:40",
      type: "events",
      priority: "medium",
      read: false
    },
    {
      id: 6,
      source: "ICT Support",
      text: "Student portal maintenance is scheduled for Saturday from 11:00pm to 1:00am.",
      time: "Yesterday",
      timestamp: "Thu, 02 Apr, 09:00",
      type: "system",
      priority: "high",
      read: false
    }
  ],
  totalAnnouncements: 12,

  fees: {
    paid: 2000,
    remaining: 1350.50,
    total: 3350.50,
    status: "Paying", // Options: "Fully Paid", "Paying", "Not Paid"
    dueDate: "2024-08-30",
    currency: "GHS",
    breakdown: [
      { name: "Tuition", amount: 2500, paid: 1500 },
      { name: "Hostel", amount: 500, paid: 500 },
      { name: "Other Fees", amount: 350.50, paid: 0 }
    ]
  },

  lectures: [
    {
      id: 1,
      course: "Mathematical Investigation",
      courseCode: "MATH101",
      time: "6:30 - 8:30am",
      venue: "Room 201",
      lecturer: "Dr. Mensah"
    },
    {
      id: 2,
      course: "Professional Practice and Ethics in Teaching",
      courseCode: "EDUC202",
      time: "9:30 - 12:30pm",
      venue: "Lecture Hall 3",
      lecturer: "Prof. Asante"
    },
    {
      id: 3,
      course: "Performing Arts Business",
      courseCode: "ARTS303",
      time: "1:30 - 3:30pm",
      venue: "Arts Theater",
      lecturer: "Ms. Adjei"
    }
  ],

  portalLinks: [
    {
      label: "Register Courses",
      icon: "book",
      action: 'register_courses',
      url: 'https://portal.ucc.edu.gh/course-registration'
    },
    {
      label: "Check Results",
      icon: "graduation",
      action: 'check_results',
      url: 'https://portal.ucc.edu.gh/results'
    }
  ],

  sharether: {
    description: "Sharether helps you get resources and learn. Read educative articles and get past questions for all your courses.",
    link: "https://sharether.com",
    internalPath: "/resources/sharether"
  },

  // Additional dashboard metrics
  metrics: {
    attendance: 85,
    cgpa: 3.5,
    assignmentsDue: 3,
    libraryBooks: 2
  }
};

// Helper function to get time-based greeting
export const getTimeBasedGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

// Helper function to format user display name
export const formatUserName = (user) => {
  if (!user) return "Sir Boateng";
  
  const title = user.title || (user.gender === 'female' ? 'Madam' : 'Sir');
  
  if (user.firstName && user.lastName) {
    return `${title} ${user.firstName} ${user.lastName}`;
  }
  if (user.lastName) {
    return `${title} ${user.lastName}`;
  }
  if (user.firstName) {
    return `${title} ${user.firstName}`;
  }
  if (user.fullName) {
    return `${title} ${user.fullName}`;
  }
  
  return "Sir Boateng";
};

// Helper function to get announcement route
export const getAnnouncementRoute = (announcement) => {
  return `/announcements/${announcement.id}`;
};

// Helper function to get course route
export const getCourseRoute = (course) => {
  return `/academics/courses/${course.courseCode.toLowerCase()}`;
};

// Helper function to get fee payment route
export const getFeePaymentRoute = (feeType = 'general') => {
  return `/fees/pay/${feeType}`;
};
