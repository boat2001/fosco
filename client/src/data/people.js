// College people directory: management, officers and staff.
//
// Every person is listed once in PEOPLE, keyed by a stable id that is also the
// profile's deep link (?profile=<id>). The lists further down only say where a
// person appears and in what role, so someone who is both a lecturer and an
// officer has one profile showing every role they hold.
//
// Names, roles and photographs come from the original fosco.edu.gh staff and
// department pages. `bio`, `qualifications` and `email` are optional — fill
// these in as the College supplies them and the profile modal will show them.

export const PEOPLE = {
  // Principal from 1 November 2026. TODO: photograph, profile and qualifications still to be supplied by the College.
  'dandy-george-dampson': { name: 'Prof. Dandy George Dampson' },
  // Governing Council chair. TODO: name, photograph and profile still to be supplied by the College.
  'council-chair': {
    name: 'Name to be confirmed',
    bio: [
      'The Chairperson leads the Governing Council of Foso College of Education, the body responsible under the Colleges of Education Act, 2012 (Act 847) for setting the College’s policies, approving its budget and overseeing its governance.',
      'Council works alongside the Principal and College management to safeguard academic standards, sound financial management and the welfare of lecturers, staff and student teachers.',
    ],
  },
  'regina-sally-maison': { name: 'Dr. Regina Sally Maison', image: '/media/2021/12/99A4949.jpg' },
  'kwabena-kyereme': { name: 'Mr. Kwabena A. Kyereme', image: '/media/2021/12/99A4837-e1687962486564.jpg' },
  'ebenezer-takyi-danquah': { name: 'Mr. Ebenezer Takyi-Danquah', image: '/media/2021/12/99A4828.jpg' },
  'rebecca-esi-ampofo': { name: 'Ms. Rebecca Esi Ampofo', image: '/media/2022/06/99A4869.jpg' },
  'michael-brewu-mensah': { name: 'Mr. Michael Brewu Mensah', image: '/media/2021/12/99A4841.jpg' },
  'eddie-essel-dadzie': { name: 'Mr. Eddie Essel-Dadzie', image: '/media/2022/05/99A4810.jpg' },
  'jonathan-lord-sam': { name: 'Mr. Jonathan Lord-Sam', image: '/media/2022/05/99A4942.jpg' },
  'emmanuel-boateng': { name: 'Mr. Emmanuel Boateng', image: '/media/2022/07/99A4823-e1658938144711.jpg' },
  // TODO: photographs still to be supplied by the College.
  'dzifa-amedzome': { name: 'Mrs. Dzifa Amedzome' },
  'prosper-avea': { name: 'Mr. Prosper Avea' },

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
  // TODO: full name and photograph still to be supplied by the College.
  komasi: { name: 'Mr. Komasi' },

  // Education Studies
  'kennedy-boe-doe': { name: 'Mr. Kennedy Boe-Doe', image: '/media/2022/07/99A5160.jpg' },
  'mabel-anane': { name: 'Ms. Mabel Anane', image: '/media/2022/07/99A4896-e1658676026172.jpg' },
  'sylvester-tenkorang': { name: 'Dr. Sylvester Tenkorang', image: '/media/2022/07/99A4867-e1658676352675.jpg' },
};

/** A list entry: who, in what role, and (optionally) which unit or department. */
const at = (id, role, unit) => ({ id, role, unit });

/** The current Principal, whose profile leads the Principal Officers page. */
export const PRINCIPAL_ID = 'dandy-george-dampson';

export const MANAGEMENT = [
  at(PRINCIPAL_ID, 'Principal'),
  at('regina-sally-maison', 'Vice Principal'),
  at('kwabena-kyereme', 'Finance Officer'),
  at('ebenezer-takyi-danquah', 'Internal Auditor'),
  at('george-ampem-darko', 'Students’ Affairs'),
  at('dzifa-amedzome', 'College Librarian'),
  at('assafuah-drokow', 'Quality Assurance'),
  at('prosper-avea', 'Deputy, Quality Assurance'),
];

/**
 * Governing Council seats. Names are still to be supplied by the College:
 * give each seat an `id` from PEOPLE (or a `name`) as members are confirmed.
 */
const seat = (key, role, name = 'Name to be confirmed') => ({ id: `council-${key}`, name, role });
export const COUNCIL = [
  { id: 'council-chair', role: 'Chairperson' },
  at(PRINCIPAL_ID, 'Principal (Member)'),
  seat('university', 'Representative, University of Cape Coast'),
  seat('gtec', 'Representative, Ghana Tertiary Education Commission'),
  seat('lecturers', 'Representative, College Lecturers'),
  seat('staff', 'Representative, Non-Teaching Staff'),
  seat('alumni', 'Representative, Alumni Association'),
  seat('students', 'Representative, Students’ Representative Council'),
];

/** A head of unit whose name the College has yet to confirm. */
const unitHead = (key, role) => ({ id: `unit-${key}`, name: 'Name to be confirmed', role });

export const OFFICERS = [
  at('kwabena-kyereme', 'Finance Officer'),
  at('ebenezer-takyi-danquah', 'Internal Auditor'),
  at('michael-brewu-mensah', 'Procurement Officer'),
  at('eddie-essel-dadzie', 'IT Officer'),
  at('jonathan-lord-sam', 'Stores Officer'),
  at('emmanuel-boateng', 'Assessment Officer'),
  // TODO: names and photographs of these heads of unit still to be supplied by the College.
  unitHead('hr', 'Human Resource Officer'),
  unitHead('maintenance', 'Head of Maintenance'),
  unitHead('security', 'Head of Security'),
  unitHead('grounds', 'Head of Grounds'),
  unitHead('kitchen', 'Head of Kitchen'),
];

/** Teaching staff by department, Head of Department first. Education Studies leads the page. */
export const TEACHING_STAFF = [
  {
    department: 'Education Studies Department',
    href: '/education-department',
    members: [
      at('sylvester-tenkorang', 'Head of Department'),
      at('regina-sally-maison', 'Lecturer, Education Studies'),
      at('kennedy-boe-doe', 'Lecturer, Education Studies'),
      at('mabel-anane', 'Lecturer, Education Studies'),
    ],
  },
  {
    department: 'Languages Department',
    href: '/languages-department',
    members: [
      at('jerome-nketsiah', 'Head of Department'),
      at('leticia-asamoah', 'Lecturer, Languages'),
      at('fiifi-kennedy', 'Lecturer, Languages'),
      at('ruby-jecty', 'Lecturer, Languages'),
      at('faustina-nana-taylor', 'Lecturer, Languages'),
      at('emmanuel-boateng', 'Lecturer, Languages'),
    ],
  },
  {
    department: 'Creative Arts Department',
    href: '/creative-arts-department',
    members: [
      at('robert-mensah', 'Head of Department'),
      at('anthony-yawson', 'Lecturer, Visual Arts'),
    ],
  },
  {
    department: 'Social Sciences Department',
    href: '/social-sciences-department',
    members: [
      at('john-paul-annan', 'Head of Department'),
      at('george-ampem-darko', 'Lecturer, Social Sciences'),
      at('rebecca-esi-ampofo', 'Lecturer, Social Sciences'),
      at('ibrahim-inusah', 'Lecturer, Social Sciences'),
    ],
  },
  {
    department: 'Mathematics & ICT Department',
    href: '/mathematics-ict',
    members: [
      at('gabriel-ansah', 'Head of Department'),
      at('george-yeboah-mensah', 'Lecturer, Mathematics'),
      at('john-mensah', 'Lecturer, Mathematics'),
      at('doris-baah', 'Lecturer, Mathematics'),
      at('charles-yankson', 'Lecturer, Mathematics'),
      at('mary-acquah', 'Lecturer, Mathematics'),
      at('michael-biney-quansah', 'Lecturer, ICT'),
    ],
  },
  {
    department: 'Science Department',
    href: '/science-department',
    members: [
      at('francis-quansah', 'Head of Department'),
      at('judith-asabil', 'Lecturer, Science'),
      at('assafuah-drokow', 'Lecturer, Science'),
      at('michael-kofi-annan', 'Lecturer, Science'),
      at('victoria-adu-abrefa', 'Lecturer, Science'),
      at('solomon-essel-sam', 'Lecturer, Science'),
      at('charles-appiah', 'Lecturer, Science'),
      at('isaac-asare', 'Lecturer, Science'),
    ],
  },
  {
    department: 'Vocational Skills Department',
    href: '/vocational-skills-department',
    members: [
      at('komasi', 'Head of Department'),
      at('comfort-arthur', 'Lecturer, Vocational Skills'),
      at('edger-stephen-boadi', 'Lecturer, Vocational Skills'),
    ],
  },
];

/**
 * Non-teaching staff by unit, Head of Unit first, laid out like the teaching
 * staff. A unit with no members yet still appears, marked as awaiting
 * profiles — add people to PEOPLE above, then list them here with at(id, role).
 */
const HEAD = 'Head of Unit';
export const NON_TEACHING_STAFF = [
  { department: 'Finance', members: [at('kwabena-kyereme', HEAD)] },
  { department: 'Audit', members: [at('ebenezer-takyi-danquah', HEAD)] },
  { department: 'Procurement', members: [at('michael-brewu-mensah', HEAD)] },
  { department: 'Stores', members: [at('jonathan-lord-sam', HEAD)] },
  { department: 'Human Resource', members: [unitHead('hr', HEAD)] },
  { department: 'ICT', members: [at('eddie-essel-dadzie', HEAD)] },
  { department: 'Library', members: [at('dzifa-amedzome', HEAD)] },
  { department: 'Maintenance', members: [unitHead('maintenance', HEAD)] },
  { department: 'Kitchen & Catering', members: [unitHead('kitchen', HEAD)] },
  { department: 'Security', members: [unitHead('security', HEAD)] },
  { department: 'Transport', members: [] },
  { department: 'Grounds & Sanitation', members: [unitHead('grounds', HEAD)] },
];

/**
 * Staff the College remembers: those who have passed on, and those who have
 * retired. Each list shows on its staff page only once it has someone in it.
 */
export const TEACHING_MEMORIAL = {
  inMemoriam: [at('richard-morrison', 'Former Head of Department, Languages')],
  retired: [
    at('bismark-johns-ntsiful', 'Former Head of Department, Creative Arts'),
    at('juliana-ekuban', 'Lecturer, Social Sciences'),
  ],
};

export const NON_TEACHING_MEMORIAL = {
  inMemoriam: [],
  retired: [],
};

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
  { name: 'Dr. Anthony Baabereyir', years: '2018 – 2026' },
];

const SECTIONS = [
  { label: 'Key Officers', href: '/management', entries: MANAGEMENT },
  { label: 'Governing Council', href: '/governing-council', entries: COUNCIL },
  { label: 'Head of Units', href: '/officers', entries: OFFICERS },
  ...TEACHING_STAFF.map((group) => ({ label: group.department, href: group.href, entries: group.members })),
  ...NON_TEACHING_STAFF.map((group) => ({ label: group.department, href: '/non-teaching-staff', entries: group.members })),
  { label: 'In Memoriam', href: '/teaching-staff#in-memoriam', entries: TEACHING_MEMORIAL.inMemoriam },
  { label: 'Retired Staff', href: '/teaching-staff#retired', entries: TEACHING_MEMORIAL.retired },
  { label: 'In Memoriam', href: '/non-teaching-staff#in-memoriam', entries: NON_TEACHING_MEMORIAL.inMemoriam },
  { label: 'Retired Staff', href: '/non-teaching-staff#retired', entries: NON_TEACHING_MEMORIAL.retired },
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
