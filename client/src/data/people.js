// College people directory: management, officers and staff.
//
// Every person is listed once in PEOPLE, keyed by a stable id that is also the
// profile's deep link (?profile=<id>). The lists further down only say where a
// person appears and in what role, so someone who is both a tutor and an
// officer has one profile showing every role they hold.
//
// Names, roles and photographs come from the original fosco.edu.gh staff and
// department pages. `bio`, `qualifications` and `email` are optional — only the
// Principal's profile was published on the old site, so fill these in as the
// College supplies them and the profile modal will show them.

export const PEOPLE = {
  'anthony-baabereyir': {
    name: 'Dr. Anthony Baabereyir',
    image: '/media/2021/12/99A6097.jpg',
    bio: [
      'Before becoming Principal of Foso College of Education, Dr. Baabereyir served as a faculty member at the University of Education, Winneba, from 2000 to 2018, teaching and supervising undergraduate and graduate research.',
      'At Winneba he led three academic units — the Department of Business Education, the Department of Geography Education and the Centre for African Studies. He has authored books and published widely in academic journals, and assumed office as Principal on 1 November 2018.',
    ],
    qualifications: [
      'PhD in Geography — University of Nottingham, United Kingdom',
      'MPhil in Geography — Trondheim, Norway',
      'B.A. Geography — University of Ghana',
    ],
  },
  'regina-sally-maison': { name: 'Dr. Regina Sally Maison', image: '/media/2021/12/99A4949.jpg' },
  'kwabena-kyereme': { name: 'Mr. Kwabena A. Kyereme', image: '/media/2021/12/99A4837-e1687962486564.jpg' },
  'ebenezer-takyi-danquah': { name: 'Mr. Ebenezer Takyi-Danquah', image: '/media/2021/12/99A4828.jpg' },
  'rebecca-esi-ampofo': { name: 'Ms. Rebecca Esi Ampofo', image: '/media/2022/06/99A4869.jpg' },
  'jonathan-agbamey': { name: 'Mr. Jonathan Agbamey', image: '/media/2021/12/99A5131-Recovered-e1658665962213.jpg' },
  'emmanuel-enninful': { name: 'Mr. Emmanuel A. Enninful', image: '/media/2022/07/99A4936-e1658679266627.jpg' },
  'michael-brewu-mensah': { name: 'Mr. Michael Brewu Mensah', image: '/media/2021/12/99A4841.jpg' },
  'eddie-essel-dadzie': { name: 'Mr. Eddie Essel-Dadzie', image: '/media/2022/05/99A4810.jpg' },
  'frederick-idan': { name: 'Mr. Frederick Idan', image: '/media/2022/05/99A4818.jpg' },
  'jonathan-lord-sam': { name: 'Mr. Jonathan Lord-Sam', image: '/media/2022/05/99A4942.jpg' },
  'emmanuel-boateng': { name: 'Mr. Emmanuel Boateng', image: '/media/2022/07/99A4823-e1658938144711.jpg' },

  // Languages
  'richard-morrison': { name: 'Mr. Richard Morrison', image: '/media/2022/05/99A5140-Recovered.jpg' },
  'leticia-asamoah': { name: 'Ms. Leticia Asamoah', image: '/media/2022/05/99A4903-e1658669941230.jpg' },
  'fiifi-kennedy': { name: 'Mr. Fiifi Kennedy', image: '/media/2022/05/99A5282.jpg' },
  'ruby-jecty': { name: 'Ms. Ruby Jecty', image: '/media/2022/05/99A4832-e1659524443981.jpg' },
  'jerome-nketsiah': { name: 'Dr. Jerome Nketsiah', image: '/media/2022/07/99A5146-e1658937962845.jpg' },
  'faustina-nana-taylor': { name: 'Ms. Faustina Nana Taylor', image: '/media/2022/07/99A4826-e1658938027466.jpg' },

  // Creative Arts
  'bismark-johns-ntsiful': { name: 'Mr. Bismark Johns Ntsiful', image: '/media/2022/06/99A4965.jpg' },
  'anthony-yawson': { name: 'Mr. Anthony Yawson', image: '/media/2022/05/99A5201-e1658680145205.jpg' },

  // Social Sciences
  'george-ampem-darko': { name: 'Mr. George Ampem-Darko', image: '/media/2022/06/99A5143-Recovered.jpg' },
  'john-paul-annan': { name: 'Mr. John Paul Annan', image: '/media/2022/06/99A5128-Recovered.jpg' },
  'robert-mensah': { name: 'Mr. Robert Mensah', image: '/media/2022/06/99A4876.jpg' },
  'juliana-ekuban': { name: 'Ms. Juliana Ivy Araba Ekuban', image: '/media/2022/06/99A4852-e1658669545294.jpg' },
  'ibrahim-inusah': { name: 'Mr. Ibrahim Inusah', image: '/media/2022/05/99A5166.jpg' },

  // Mathematics & ICT
  'george-yeboah-mensah': { name: 'Mr. George Yeboah Mensah', image: '/media/2022/07/99A4940-e1658673231416.jpg' },
  'john-mensah': { name: 'Mr. John Mensah', image: '/media/2021/12/99A4899-e1658672474317.jpg' },
  'doris-baah': { name: 'Ms. Doris Baah', image: '/media/2021/12/99A4956-e1658672363927.jpg' },
  'charles-yankson': { name: 'Mr. Charles Yankson', image: '/media/2022/07/99A4909-e1658672781101.jpg' },
  'mary-acquah': { name: 'Ms. Mary Acquah', image: '/media/2022/07/99A4813-e1658674383896.jpg' },
  'michael-biney-quansah': { name: 'Mr. Michael Biney Quansah', image: '/media/2022/07/99A4814-e1658674125818.jpg' },
  'gabriel-ansah': { name: 'Mr. Gabriel Ansah', image: '/media/2022/07/99A4963-e1658674679638.jpg' },

  // Science
  'judith-asabil': { name: 'Ms. Judith Asabil', image: '/media/2022/07/99A4892-e1658678685277.jpg' },
  'francis-quansah': { name: 'Mr. Francis Quansah', image: '/media/2022/05/99A4933-e1658677529778.jpg' },
  'assafuah-drokow': { name: 'Dr. A. Assafuah-Drokow', image: '/media/2022/07/99A4885-e1658678046467.jpg' },
  'michael-kofi-annan': { name: 'Mr. Michael Kofi Annan', image: '/media/2022/07/99A4913-e1658678621564.jpg' },
  'victoria-adu-abrefa': { name: 'Ms. Victoria Adu-Abrefa', image: '/media/2022/07/99A4925-e1658679089481.jpg' },
  'solomon-essel-sam': { name: 'Mr. Solomon Essel Sam', image: '/media/2022/07/99A4880-e1658679625232.jpg' },
  'charles-appiah': { name: 'Mr. Charles Appiah', image: '/media/2022/07/99A4888-e1658679847147.jpg' },
  'isaac-asare': { name: 'Mr. Isaac Asare', image: '/media/2022/05/asare2.jpg' },

  // Vocational Skills
  'comfort-arthur': { name: 'Ms. Comfort Arthur', image: '/media/2022/05/99A5152-Recovered-Recovered-e1658680557136.jpg' },
  'edger-stephen-boadi': { name: 'Mr. Edger Stephen Boadi', image: '/media/2022/07/99A4861-e1658680848407.jpg' },

  // Education Studies
  'kennedy-boe-doe': { name: 'Mr. Kennedy Boe-Doe', image: '/media/2022/07/99A5160.jpg' },
  'mabel-anane': { name: 'Ms. Mabel Anane', image: '/media/2022/07/99A4896-e1658676026172.jpg' },
  'sylvester-tenkorang': { name: 'Mr. Sylvester Tenkorang', image: '/media/2022/07/99A4867-e1658676352675.jpg' },
};

/** A list entry: who, in what role, and (optionally) which unit or department. */
const at = (id, role, unit) => ({ id, role, unit });

export const MANAGEMENT = [
  at('anthony-baabereyir', 'Principal'),
  at('regina-sally-maison', 'Vice Principal'),
  at('kwabena-kyereme', 'Finance Officer'),
  at('ebenezer-takyi-danquah', 'Internal Auditor'),
  at('rebecca-esi-ampofo', 'Students’ Affairs'),
  at('jonathan-agbamey', 'Ag. College Librarian'),
  at('emmanuel-enninful', 'Quality Assurance'),
];

export const OFFICERS = [
  at('kwabena-kyereme', 'Finance Officer'),
  at('ebenezer-takyi-danquah', 'Internal Auditor'),
  at('michael-brewu-mensah', 'Procurement Officer'),
  at('eddie-essel-dadzie', 'IT Officer'),
  at('frederick-idan', 'Estate Officer'),
  at('jonathan-lord-sam', 'Stores Officer'),
  at('emmanuel-boateng', 'Assessment Officer'),
];

/** Teaching staff by department, Head of Department first. Education Studies leads the page. */
export const TEACHING_STAFF = [
  {
    department: 'Education Studies Department',
    href: '/education-department',
    members: [
      at('kennedy-boe-doe', 'Head of Department'),
      at('regina-sally-maison', 'Tutor, Education Studies'),
      at('mabel-anane', 'Tutor, Education Studies'),
      at('sylvester-tenkorang', 'Tutor, Education Studies'),
    ],
  },
  {
    department: 'Languages Department',
    href: '/languages-department',
    members: [
      at('richard-morrison', 'Head of Department'),
      at('leticia-asamoah', 'Tutor, Languages'),
      at('fiifi-kennedy', 'Tutor, Languages'),
      at('ruby-jecty', 'Tutor, Languages'),
      at('jerome-nketsiah', 'Tutor, Languages'),
      at('faustina-nana-taylor', 'Tutor, Languages'),
      at('emmanuel-boateng', 'Tutor, Languages'),
    ],
  },
  {
    department: 'Creative Arts Department',
    href: '/creative-arts-department',
    members: [
      at('bismark-johns-ntsiful', 'Head of Department'),
      at('anthony-yawson', 'Tutor, Visual Arts'),
    ],
  },
  {
    department: 'Social Sciences Department',
    href: '/social-sciences-department',
    members: [
      at('george-ampem-darko', 'Head of Department'),
      at('john-paul-annan', 'Tutor, Social Sciences'),
      at('rebecca-esi-ampofo', 'Tutor, Social Sciences'),
      at('robert-mensah', 'Tutor, Social Sciences'),
      at('juliana-ekuban', 'Tutor, Social Sciences'),
      at('ibrahim-inusah', 'Tutor, Social Sciences'),
    ],
  },
  {
    department: 'Mathematics & ICT Department',
    href: '/mathematics-ict',
    members: [
      at('george-yeboah-mensah', 'Head of Department'),
      at('john-mensah', 'Tutor, Mathematics'),
      at('doris-baah', 'Tutor, Mathematics'),
      at('charles-yankson', 'Tutor, Mathematics'),
      at('mary-acquah', 'Tutor, Mathematics'),
      at('michael-biney-quansah', 'Tutor, ICT'),
      at('gabriel-ansah', 'Tutor, ICT'),
    ],
  },
  {
    department: 'Science Department',
    href: '/science-department',
    members: [
      at('judith-asabil', 'Head of Department'),
      at('francis-quansah', 'Tutor, Science'),
      at('assafuah-drokow', 'Tutor, Science'),
      at('michael-kofi-annan', 'Tutor, Science'),
      at('victoria-adu-abrefa', 'Tutor, Science'),
      at('solomon-essel-sam', 'Tutor, Science'),
      at('charles-appiah', 'Tutor, Science'),
      at('isaac-asare', 'Tutor, Science'),
    ],
  },
  {
    department: 'Vocational Skills Department',
    href: '/vocational-skills-department',
    members: [
      at('comfort-arthur', 'Head of Department'),
      at('edger-stephen-boadi', 'Tutor, Vocational Skills'),
    ],
  },
];

/**
 * Non-teaching staff by department. A department with no members yet still
 * appears on the page, marked as awaiting profiles — add people to PEOPLE
 * above, then list them here with at(id, role).
 */
export const NON_TEACHING_STAFF = [
  {
    department: 'Finance & Audit',
    text: 'Fees, payments, budgeting and the College’s internal controls.',
    members: [at('kwabena-kyereme', 'Finance Officer'), at('ebenezer-takyi-danquah', 'Internal Auditor')],
  },
  {
    department: 'Procurement & Stores',
    text: 'Purchasing, supplies and the management of College stores.',
    members: [at('michael-brewu-mensah', 'Procurement Officer'), at('jonathan-lord-sam', 'Stores Officer')],
  },
  {
    department: 'Estates',
    text: 'Buildings, grounds and halls of residence across the campus.',
    members: [at('frederick-idan', 'Estate Officer')],
  },
  {
    department: 'ICT',
    text: 'The College’s computers, network and information systems.',
    members: [at('eddie-essel-dadzie', 'IT Officer')],
  },
  {
    department: 'Library',
    text: 'The College library and e-learning resources.',
    members: [at('jonathan-agbamey', 'Ag. College Librarian')],
  },
  {
    department: 'Kitchen & Catering',
    text: 'Prepares and serves meals for students in the dining hall.',
    members: [],
  },
  {
    department: 'Security',
    text: 'Keeps the campus, halls of residence and College property safe, day and night.',
    members: [],
  },
  {
    department: 'Carpentry',
    text: 'Builds and repairs furniture, doors, roofing and fittings across campus.',
    members: [],
  },
  {
    department: 'Electrical',
    text: 'Maintains the College’s power supply, lighting and electrical installations.',
    members: [],
  },
  {
    department: 'Transport',
    text: 'Drives and maintains the College’s vehicles.',
    members: [],
  },
  {
    department: 'Grounds & Sanitation',
    text: 'Keeps the compound, lawns and shared facilities clean and well kept.',
    members: [],
  },
];

/** Past heads of the College, earliest first. */
export const PAST_PRINCIPALS = [
  { name: 'Mr. R. R. Essah', years: '1965 – 1975' },
  { name: 'Mr. E. A. Graham', years: '1975 – 1980' },
  { name: 'Mr. E. O. Gyarteng', years: '1980 – 1988' },
  { name: 'Rev. Bruce Asare', years: '1988 – 1991' },
  { name: 'Mr. M. A. Kwofie', years: '1991 – 1996' },
  { name: 'Mr. J. S. Ocran', years: '1996 – 1999' },
  { name: 'Mr. J. B. K. Mensah', years: '1999 – 2010' },
  { name: 'Dr. Nana Kwaku Asiedu', years: '2011 – 2018' },
];

const SECTIONS = [
  { label: 'Management', href: '/management', entries: MANAGEMENT },
  { label: 'Officers', href: '/officers', entries: OFFICERS },
  ...TEACHING_STAFF.map((group) => ({ label: group.department, href: group.href, entries: group.members })),
  ...NON_TEACHING_STAFF.map((group) => ({ label: group.department, href: '/non-teaching-staff', entries: group.members })),
];

/** Every role a person holds across the directory, each with the page it belongs to. */
export function rolesFor(id) {
  const roles = [];
  for (const section of SECTIONS) {
    for (const entry of section.entries) {
      if (entry.id !== id) continue;
      // The same role can appear on both Officers and a unit list; show it once.
      if (!roles.some((r) => r.role === entry.role)) roles.push({ role: entry.role, label: section.label, href: section.href });
    }
  }
  return roles;
}

const normalise = (name = '') => name.toLowerCase().replace(/^(mr|mrs|ms|dr|rev|prof)\.?\s+/, '').replace(/[^a-z]/g, '');
const byName = new Map(Object.entries(PEOPLE).map(([id, person]) => [normalise(person.name), id]));

/** Matches a name from archived page content to its directory id, if there is one. */
export const findPersonId = (name) => byName.get(normalise(name));

export const countTeaching = () => new Set(TEACHING_STAFF.flatMap((g) => g.members.map((m) => m.id))).size;
