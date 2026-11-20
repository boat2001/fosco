export const colleges = {
  foso_college: {
    name: 'Foso College of Education',
    logo: require('../../assets/fosco.png'),
    city: 'Foso'
  },
  komenda_college: {
    name: 'Komenda College of Education',
    logo: require('../../assets/fosco.png'),
    city: 'Komenda'
  }
};

export const rolesTitles = {
  student: 'Student',
  src_rep: 'SRC',
  course_rep: 'Course Rep',
  hall_rep: 'Hall Rep',
  department_rep: 'Dept. Rep'
};

export const getRoleDisplayNameFromUser = (user) => {
  if (!user || !user.activeRole) return 'Student';
  return rolesTitles[user.activeRole] || user.activeRole.replace('_', ' ');
};
