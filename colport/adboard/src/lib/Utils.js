export const colleges = {
  foso: {
    name: "Fosco College of Education",
    logo: "/adboard/fosco.png",
    city: "Foso"
  }
};

export const resolveCollegeInfo = (user) => {
  const fallback = colleges.foso;
  if (!user) return fallback;

  const apiCollege = user.college || user.collegeInfo;
  if (apiCollege && typeof apiCollege === "object") {
    return {
      name: apiCollege.name || apiCollege.shortName || fallback.name,
      logo: apiCollege.logoUrl || apiCollege.logo || fallback.logo,
      city: apiCollege.city || fallback.city,
      country: apiCollege.country || "",
      shortName: apiCollege.shortName || "",
      address: apiCollege.address || "",
      contactEmail: apiCollege.contactEmail || "",
      contactPhone: apiCollege.contactPhone || "",
      primaryColor: apiCollege.primaryColor || ""
    };
  }

  if (user.collegeId && colleges[user.collegeId]) return colleges[user.collegeId];
  return fallback;
};

export const rolesTitles = {
  it_office: "ICT Officer",
  principal: "Principal",
  vice_principal: "Vice Principal",
  accounts_office: "Accounts Officer",
  finance_office: "Finance Officer",
  registry: "Registrar",
  academic: "Academic Affairs Officer",
  librarian: "College Librarian",
  secretary: "College Secretary",
  sts: "STS Officer",
  auditor: "College Auditor",
  student_affairs: "Student Affairs Officer",
  quality_assurance: "Quality Assurance Officer",
  procurement: "Procurement Officer",
  maintenance: "Maintenance Officer",
  estate: "Estate Officer",
  stores: "Stores Officer",
  transport: "Transport Officer",
  counsellor: "College Counsellor",
  hod: "Head of Department",
  hall_master: "Hall Master",
  src: "SRC President",

  // lecturers
  lecturer: "Lecturer",
};

export const getRoleDisplayName = (roleKey) => {
  return rolesTitles[roleKey] || roleKey || "Account";
};

export const getRoleDisplayNameFromUser = (user) => {
  const role = user?.activeRole || user?.mainRole;
  return getRoleDisplayName(role);
};

export const getUserDisplayName = (user) => {
  return user?.fullName || getRoleDisplayNameFromUser(user) || user?.username || "Account";
};

export const roleDefaultRoutes = {
    // dominant
    it_office: "/it-dashboard",
    principal: "/principal-dashboard",
    vice_principal: "/vice-dashboard",
    accounts_office: "/accounts-dashboard",
    finance_office: "/finance-dashboard",
    registry: "/registry-dashboard",
    academic: "/academic-dashboard",
    librarian: "/library-dashboard",
    secretary: "/secretary-dashboard",
  
    // semi-dominant
    sts: "/sts-dashboard",
    auditor: "/auditor-dashboard",
    student_affairs: "/student-affairs-dashboard",
    quality_assurance: "/quality-assurance-dashboard",
    procurement: "/procurement-dashboard",
    maintenance: "/maintenance-dashboard",
    estate: "/estate-dashboard",
    stores: "/stores-dashboard",
    transport: "/transport-dashboard",
  
    // non-dominant
    counsellor: "/counsellor-dashboard",
    hod: "/hod-dashboard",
    hall_master: "/hall-dashboard",
    lecturer: "/lecturer-dashboard",
    src: "/src-dashboard",
  };


