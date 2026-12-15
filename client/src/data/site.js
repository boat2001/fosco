// Site-wide constants: navigation, contact details and the curated homepage copy.
// Navigation mirrors the menu structure of the original fosco.edu.gh site.

export const SITE = {
  name: 'Foso College of Education',
  short: 'FOSCO',
  tagline: 'Training quality teachers since 1965',
  motto: 'Character, Wisdom, Knowledge',
  logo: '/media/2021/12/FOSCO-LOGO-HEAD-new-1.svg',
  logoLight: '/media/2021/12/FOSCO-LOGO-HEAD-new-1.svg',
  established: 1965,
};

export const CAMPUS_HIGHLIGHTS = [
  {
    title: 'Fully residential',
    text: 'A welcoming campus with halls of residence and student support close at hand.',
    icon: 'building',
    href: '/halls',
  },
  {
    title: 'Quality programmes',
    text: 'Teacher education programmes affiliated to the University of Cape Coast.',
    icon: 'book',
    href: '/academic-programmes',
  },
  {
    title: 'Seven departments',
    text: 'Specialist departments prepare confident, capable teachers for Ghanaian schools.',
    icon: 'users',
    href: '/departments',
  },
  {
    title: 'Student wellbeing',
    text: 'Guidance, counselling and an inclusive community support every student.',
    icon: 'heart',
    href: '/counselling',
  },
];

export const CONTACT = {
  phone: '+233 303-981-273',
  phoneHref: 'tel:+233303981273',
  email: 'info@fosco.edu.gh',
  address: ['Assin Fosu–Kumasi Road', 'P.O. Box 87, Assin Fosu', 'Central Region, Ghana'],
  // Facebook is the College's confirmed page. The other handles follow the same
  // name and still need confirming with the College before launch.
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/fosocollegeofficial/', icon: 'facebook' },
    { label: 'X (Twitter)', href: 'https://x.com/fosocollegeofficial', icon: 'x' },
    { label: 'Instagram', href: 'https://www.instagram.com/fosocollegeofficial/', icon: 'instagram' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/school/fosocollegeofficial/', icon: 'linkedin' },
    { label: 'YouTube', href: 'https://www.youtube.com/@fosocollegeofficial', icon: 'youtube' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@fosocollegeofficial', icon: 'tiktok' },
  ],
};

export const ADMISSIONS = {
  academicYear: '2026/2027',
  deadline: '30 September 2026',
  // Machine-readable twin of `deadline`, for the countdown on the homepage.
  deadlineISO: '2026-09-30',
  fee: 'GHS 350',
  portal: 'https://admission.coeportal.edu.gh/',
};

/** Whether applications are still open: through the end of the closing day (Ghana is on UTC). */
export const admissionsOpen = (now = Date.now()) => now <= Date.parse(`${ADMISSIONS.deadlineISO}T23:59:59Z`);

/*
 * Colport powers the signed-in portals: Howfar for students, Adboard for staff.
 * The portal page signs people in against the Colport API and hands them over
 * with a one-time code. The defaults use the unified frontend and backend.
 */
const env = import.meta.env || {};
export const COLPORT = {
  api: env.VITE_COLPORT_API_URL || '/api/colport/api',
  college: env.VITE_COLPORT_COLLEGE || 'foso',
  apps: {
    howfar: { name: 'Howfar', tagline: 'Student portal', url: env.VITE_HOWFAR_URL || '/howfar', signIn: '/login' },
    adboard: { name: 'Adboard', tagline: 'Staff portal', url: env.VITE_ADBOARD_URL || '/adboard', signIn: '/' },
  },
};

// The library is a site of its own. It is served at /library here and, once DNS points
// there, at library.fosco.edu.gh; set VITE_LIBRARY_URL to link to the subdomain instead.
export const LIBRARY_URL = env.VITE_LIBRARY_URL || (import.meta.env.MODE === 'public-site' ? 'https://library.fosco.edu.gh/' : '/library');
const LIBRARY_EXTERNAL = /^https?:/.test(LIBRARY_URL);

export const NAV = [
  { label: 'Home', href: '/' },
  {
    label: 'About',
    children: [
      { label: 'About Us', href: '/about-us' },
      { label: 'Mission & Vision', href: '/mission-vision' },
      { label: 'Principal Officers', href: '/principal' },
      { label: 'Governing Council', href: '/governing-council' },
      { label: 'Key Officers', href: '/management' },
      { label: 'Head of Units', href: '/officers' },
      { label: 'Accreditation', href: '/accreditation' },
    ],
  },
  {
    label: 'Academics',
    children: [
      { label: 'Library', href: LIBRARY_URL, external: LIBRARY_EXTERNAL },
      { label: 'Admission', href: '/admission-to-foso-college-of-education' },
      {
        label: 'Departments',
        href: '/departments',
        children: [
          { label: 'Education Studies Department', href: '/education-department' },
          { label: 'Languages Department', href: '/languages-department' },
          { label: 'Creative Arts Department', href: '/creative-arts-department' },
          { label: 'Social Sciences Department', href: '/social-sciences-department' },
          { label: 'Mathematics & ICT Department', href: '/mathematics-ict' },
          { label: 'Science Department', href: '/science-department' },
          { label: 'Vocational Skills Department', href: '/vocational-skills-department' },
        ],
      },
      { label: 'Academic Calendar', href: '/academic-calendar' },
      {
        label: 'Academic Programmes',
        href: '/academic-programmes',
        children: [
          { label: 'Primary Education', href: '/primary-education' },
          { label: 'JHS Education', href: '/jhs-education' },
        ],
      },
      { label: 'Supported Teaching in Schools', href: '/supported-teaching-in-schools' },
    ],
  },
  {
    label: 'Staff',
    children: [
      { label: 'Teaching Staff', href: '/teaching-staff' },
      { label: 'Non-Teaching Staff', href: '/non-teaching-staff' },
    ],
  },
  {
    label: 'Students',
    children: [
      { label: 'Halls', href: '/halls' },
      { label: 'SRC', href: '/src' },
      { label: 'Fees & Tuition', href: '/fees-and-tuition' },
      { label: 'Clubs & Societies', href: '/clubs-and-societies' },
      {
        label: 'Support',
        children: [
          { label: 'Counselling', href: '/counselling' },
          { label: 'Report a Concern', href: '/report-a-concern' },
          { label: 'Gender & Inclusion', href: '/gender-and-inclusion-policy' },
          { label: 'FAQs', href: '/faqs' },
        ],
      },
    ],
  },
  { label: 'Alumni', href: '/alumni' },
  { label: "Int'l Relations", href: '/international-relations' },
  {
    label: 'Resources',
    children: [
      { label: 'Gallery', href: '/gallery' },
      { label: 'Noticeboard', href: '/notices' },
      { label: 'Downloads & Links', href: '/downloads' },
      { label: 'Policies', href: '/policies' },
      { label: 'Student Handbook', href: '/student_handbook' },
    ],
  },
  {
    label: 'News',
    children: [
      { label: 'News', href: '/news' },
      { label: 'Events', href: '/events' },
    ],
  },
];

/** Footer link columns: the pages people look for most, by who is looking. */
export const FOOTER_GROUPS = [
  {
    title: 'Explore',
    links: [
      { label: 'About Us', href: '/about-us' },
      { label: 'Departments', href: '/departments' },
      { label: 'Programmes', href: '/academic-programmes' },
      { label: 'Admission', href: '/admission-to-foso-college-of-education' },
    ],
  },
  {
    title: 'Students',
    links: [
      { label: 'Academic Calendar', href: '/academic-calendar' },
      { label: 'Fees & Tuition', href: '/fees-and-tuition' },
      { label: 'Halls', href: '/halls' },
      { label: 'Counselling', href: '/counselling' },
    ],
  },
  {
    title: 'Stay updated',
    links: [
      { label: 'News', href: '/news' },
      { label: 'Events', href: '/events' },
      { label: 'Noticeboard', href: '/notices' },
      { label: 'Gallery', href: '/gallery' },
    ],
  },
];

/** Homepage hero rotation — headlines from the original slider, over campus photography. */
export const HERO_SLIDES = [
  {
    image: '/media/2022/07/99A5086-scaled.jpg',
    eyebrow: `Established since ${SITE.established}`,
    title: 'A centre of excellence for training quality teachers',
    accent: 'quality teachers',
    lead: 'Foso College of Education has been a place of learning, expression, innovation and discourse since its opening in 1965.',
  },
  {
    image: '/media/2022/07/99A5211-2.jpg',
    eyebrow: 'Fully residential',
    title: 'A residential college for preparing quality teachers',
    accent: 'residential college',
    lead: 'Well equipped halls of residence, a modern library and an e-learning centre supporting every student on campus.',
  },
  {
    image: '/media/2022/07/99A5267-2-scaled.jpg',
    eyebrow: 'Welcoming & diverse',
    title: 'Become a skilled teacher who inspires young learners',
    accent: 'skilled teacher',
    lead: 'Affiliated to the University of Cape Coast, running a four-year Bachelor of Education programme.',
  },
];

/** The seven teaching departments, with the summaries used on the original homepage. */
export const DEPARTMENTS = [
  {
    name: 'Languages Department',
    href: '/languages-department',
    image: '/media/2022/07/99A5227-scaled-e1658944150880.jpg',
    summary:
      'The department aims at helping students to improve on their English and Ghanaian Language competencies for effective teaching and learning.',
  },
  {
    name: 'Creative Arts Department',
    href: '/creative-arts-department',
    image: '/media/2022/07/99A5066-e1658700530534.jpg',
    summary:
      'Developing creativity and aesthetic appreciation through music, visual art and performing arts for the basic school classroom.',
  },
  {
    name: 'Social Sciences Department',
    href: '/social-sciences-department',
    image: '/media/2022/07/99A5225-scaled-e1658946321859.jpg',
    summary:
      'The main aim of the department is to model students morally to enable them function effectively in society as teachers and citizens.',
  },
  {
    name: 'Mathematics & ICT Department',
    href: '/mathematics-ict',
    image: '/media/2022/07/99A5198-2-e1659381756541.jpg',
    summary:
      'The ultimate aim of the department is to equip students with the professional training to meet the demands of teaching mathematics and ICT.',
  },
  {
    name: 'Science Department',
    href: '/science-department',
    image: '/media/2022/07/99A5245-e1658947387434.jpg',
    summary:
      'The aim of the department is to equip students with professional skills to meet the challenges of teaching integrated science.',
  },
  {
    name: 'Vocational Skills Department',
    href: '/vocational-skills-department',
    image: '/media/2022/07/99A5267-scaled-e1658947990259.jpg',
    summary:
      'We focus on equipping students with the knowledge, skills and attitude needed to aid the teaching of vocational and technical subjects.',
  },
  {
    name: 'Education Studies Department',
    href: '/education-department',
    image: '/media/2022/07/99A5208-1.jpg',
    summary:
      'Grounding trainees in the principles of education, child development, assessment and professional teaching practice.',
  },
];

export const STUDENT_GUIDE = [
  {
    title: 'Campus Facilities',
    href: '/halls',
    text: 'The College has well equipped halls of residence for all students.',
    icon: 'building',
  },
  {
    title: 'Policies & Regulations',
    href: '/policies',
    text: 'The institution is well managed and guided by these policies.',
    icon: 'shield',
  },
  {
    title: 'Counselling & Guidance',
    href: '/counselling',
    text: 'Staff and students are encouraged to seek guidance and counselling.',
    icon: 'heart',
  },
];

export const PILLARS = [
  { title: 'Fully residential', text: 'A fully residential teacher training college with halls for every student.' },
  { title: 'Welcoming & diverse', text: 'We are welcoming, diverse and passionate about training teachers.' },
  { title: 'Functional teachers', text: 'Become a dedicated and functional basic school teacher.' },
  { title: 'Centre of excellence', text: 'A centre of excellence for training quality teachers.' },
];

export const STATS = [
  { value: '1965', label: 'Established' },
  { value: '4', label: 'Year B.Ed. programme' },
  { value: '7', label: 'Departments' },
  { value: '60+', label: 'Years of service' },
];

/** Ticker copy — the College's motto and defining facts. */
export const MARQUEE = [
  'Character',
  'Wisdom',
  'Knowledge',
  'Established 1965',
  'Affiliated to the University of Cape Coast',
  'Fully residential',
  'Four-year Bachelor of Education',
  'Assin Fosu · Central Region',
];

/** Milestones drawn from the College's own history pages. */
export const TIMELINE = [
  {
    year: '1965',
    title: 'Founded as Foso Training College',
    text: 'Opened on 15 November as one of the Ghana Education Trust complexes by Ghana’s first President, Dr. Kwame Nkrumah — 240 students and 9 teaching staff under Mr. R. R. Essah.',
  },
  {
    year: '1965–2011',
    title: 'Every national programme, run here',
    text: 'From the Post-Middle and Post-‘B’ Certificate ‘A’ groups through specialist programmes in Agricultural Science, Mathematics and Science, to the Diploma in Basic Education.',
  },
  {
    year: '2018',
    title: 'Dr. Anthony Baabereyir becomes Principal',
    text: 'Formerly of the University of Education, Winneba, where he led the departments of Business Education, Geography Education and the Centre for African Studies.',
  },
  {
    year: '2025',
    title: 'Strategic Plan 2024–2028 launched',
    text: 'A roadmap for institutional growth and academic excellence, launched at the College in February 2025.',
  },
  {
    year: '2026',
    title: 'Prof. Dandy George Dampson becomes Principal',
    text: 'Assumed office as Principal of the College on 1 November 2026, succeeding Dr. Anthony Baabereyir.',
  },
  {
    year: 'Today',
    title: 'A four-year Bachelor of Education',
    text: 'Affiliated to the University of Cape Coast, running the Bachelor of Education (JHS) and the Diploma in Basic Education for 1,185 students.',
  },
];

/**
 * Campus-life photo strip: one lead image plus four tiles, which fills the
 * 4x2 mosaic grid exactly (see .mosaic in decor.css).
 */
export const MOSAIC = [
  '/media/2022/07/99A5086-scaled.jpg',
  '/media/2022/07/99A4990.jpg',
  '/media/2022/07/99A5028-scaled.jpg',
  '/media/2022/07/99A5211-3.jpg',
  '/media/2022/07/99A4987-scaled.jpg',
];

/**
 * The current Principal. TODO: photograph, signature and the Principal's own
 * welcome message are still to be supplied; the quote below is a draft
 * awaiting approval.
 */
export const PRINCIPAL = {
  name: 'Prof. Dandy George Dampson',
  role: 'Principal, Foso College of Education',
  image: null,
  quote:
    'Welcome to Foso College of Education. For more than sixty years this College has prepared teachers of character, wisdom and knowledge for Ghana’s basic schools, and we remain committed to that mission.',
  detail: 'Assumed office as Principal on 1 November 2026.',
};

/**
 * Home-page welcome messages, shown in turn. The Principal's is from the
 * original site. TODO: the Council Chair's and Vice-Chancellor's names,
 * photographs and messages are drafts awaiting the College's approved text.
 */
export const WELCOME_MESSAGES = [
  {
    id: 'principal',
    stamp: 'The Principal',
    short: 'Principal',
    title: 'Message from the Principal',
    name: PRINCIPAL.name,
    role: PRINCIPAL.role,
    image: PRINCIPAL.image,
    quote: PRINCIPAL.quote,
    detail: PRINCIPAL.detail,
    href: '/principal#principal',
  },
  {
    id: 'council-chair',
    stamp: 'Council Chair',
    short: 'Chair',
    title: 'Message from the Council Chair',
    name: 'Name to be confirmed',
    role: 'Chairperson, Governing Council',
    quote:
      'On behalf of the Governing Council, welcome to Foso College of Education. Council is committed to sound governance and to giving our lecturers and student teachers what they need to excel, so that every teacher who leaves Foso serves Ghana’s schools with character, skill and dedication.',
    detail: 'The Governing Council sets the College’s policies and oversees its governance and finances.',
    href: '/principal#council-chair',
  },
  {
    id: 'vice-chancellor',
    stamp: 'Vice-Chancellor',
    short: 'Vice-Chancellor',
    title: 'Message from the Vice-Chancellor',
    name: 'Name to be confirmed',
    role: 'Vice-Chancellor, University of Cape Coast',
    quote:
      'The University of Cape Coast is proud of its affiliation with Foso College of Education. Together we are raising the standard of teacher education through the four-year Bachelor of Education programme, careful quality assurance and a shared commitment to reflective, competent teachers.',
    detail: 'Foso College of Education is an affiliate college of the University of Cape Coast, which awards its degrees.',
    href: '/accreditation',
  },
];

/** The three words of the College motto, expanded. */
export const MOTTO_PILLARS = [
  {
    word: 'Character',
    text: 'Trainees are modelled morally to function effectively in society as teachers and as citizens.',
  },
  {
    word: 'Wisdom',
    text: 'Professional competence and sound judgement, built through practice in real basic-school classrooms.',
  },
  {
    word: 'Knowledge',
    text: 'Deep subject grounding across seven departments, from languages and science to vocational skills.',
  },
];

/*
 * Notice vocabulary, mirrored from the server (routes/admin.js). Kept short on
 * purpose — a long category list makes posting slower, and posting speed is the
 * whole reason the noticeboard stays current.
 */
export const NOTICE_CATEGORIES = [
  'Academic', 'Examinations', 'Fees', 'Health', 'Hostel', 'SRC', 'Sports', 'General',
];

export const NOTICE_AUDIENCES = [
  'Everyone', 'Students', 'Staff', 'Level 100', 'Level 200', 'Level 300', 'Level 400',
];
