// Academics content: admission, the academic calendar, programmes and departments.
// Wording and figures come from the archived fosco.edu.gh pages; update them here
// each academic year.

/* Admission ------------------------------------------------------------------- */

export const ADMISSION_REQUIREMENTS = [
  {
    id: 'wassce',
    label: 'WASSCE',
    title: 'WASSCE holders',
    points: [
      'Credit passes (A1–C6) in six subjects.',
      'Three core subjects, including English Language and Core Mathematics.',
      'Three elective subjects relevant to the course of study.',
    ],
  },
  {
    id: 'sssce',
    label: 'SSSCE',
    title: 'SSSCE holders',
    points: [
      'Passes (A–D) in six subjects.',
      'Three core subjects, including English Language and Core Mathematics.',
      'Three elective subjects relevant to the course of study.',
    ],
  },
  {
    id: 'gce',
    label: 'GCE A Level',
    title: 'GCE Advanced Level applicants',
    points: [
      'Passes in three subjects, at least one at Grade D or better.',
      'Credit passes (Grade 6) in five GCE Ordinary Level subjects, including English Language and Mathematics.',
      'A Science subject for non-science students, or an Arts subject for science students.',
    ],
  },
  {
    id: 'abce',
    label: 'ABCE',
    title: 'Advanced Business Certificate Examination (ABCE) applicants',
    points: [
      'Passes in three subjects, at least one at Grade D or better.',
      'Credit passes in five GBCE subjects, including English Language, Mathematics, and Integrated Science or Social Studies.',
    ],
  },
  {
    id: 'tvet',
    label: 'TVET',
    title: 'Technical and Vocational Education and Training applicants',
    points: [
      'Certificate II in three relevant trade areas from TEU, NVTI, City & Guilds or another authorised awarding body, plus NABPTEX Certificate II in lieu of passes in English and Mathematics; or',
      'NABPTEX Certificate II in a relevant trade area plus three credit passes in WASSCE/SSSCE core subjects, including English and Mathematics; or',
      'A National Certificate II in Competency Based Training (CBT) in a relevant trade area, awarded by TEU on the National TVET Qualifications Framework.',
    ],
  },
];

export const ADMISSION_STEPS = [
  {
    title: 'Buy an application voucher',
    text: 'Pay GHS 350.00 into the Colleges of Education – Ghana account at any Consolidated Bank Ghana branch, or from any mobile money wallet by dialling *924*8#.',
  },
  {
    title: 'Keep your PIN and serial number',
    text: 'On payment you receive a PIN, an application serial number and the admission website address.',
  },
  {
    title: 'Apply online',
    text: 'Visit admission.coeportal.edu.gh, fill in the form, and choose three colleges for your programme and an accompanying Ghanaian Language.',
  },
  {
    title: 'Post your printed form',
    text: 'Print the completed form and send it, with one passport photograph and copies of your results slips, by EMS priority envelope to the Principal of your first-choice college.',
  },
  {
    title: 'Watch for an SMS',
    text: 'Receipt of your application and any admission offer are sent by SMS, so give a phone number you can rely on.',
  },
];

export const ADMISSION_NOTES = [
  'Read all instructions before you complete the form — forms not properly completed will not be processed.',
  'Colleges cross-check results with the West African Examinations Council.',
  'Applicants who submit fake or falsified documents will face the legal consequences.',
  'Meeting the minimum requirements does not guarantee admission where applications exceed places.',
];

export const PROSPECTUS_URL = 'https://fosco.edu.gh/degniboo/2022/12/fosco_prospectus.pdf';

/* Academic calendar ------------------------------------------------------------ */

/**
 * Entry types drive the colour and icon on the calendar timeline.
 * Dates are ISO strings; `end` is set for entries that span several days.
 */
export const CALENDAR_TYPES = {
  ceremony: { label: 'Ceremony', icon: 'flag' },
  assessment: { label: 'Assessment', icon: 'file' },
  exams: { label: 'Examinations', icon: 'file' },
  fees: { label: 'Fees', icon: 'wallet' },
  break: { label: 'Vacation', icon: 'calendar' },
  workshop: { label: 'Workshop', icon: 'users' },
  results: { label: 'Results', icon: 'check' },
};

export const CALENDAR = {
  year: '2024/2025',
  semesters: [
    {
      id: 'first',
      label: 'First Semester',
      pdf: 'https://fosco.edu.gh/degniboo/2025/06/FOSCO_20242025_ACADEMIC_CALENDERFIRST_SEMESTER.pdf',
      entries: [
        { start: '2025-02-28', type: 'ceremony', title: 'Launch of the College Strategic Plan 2024–2028' },
        { start: '2025-03-05', type: 'ceremony', title: 'Matriculation for Level 100 students' },
        { start: '2025-03-10', end: '2025-03-15', type: 'assessment', title: 'Mid-semester quiz', levels: 'B.Ed. Levels 100, 200 and 300' },
        { start: '2025-03-31', type: 'fees', title: 'Deadline for payment of first semester examination fees' },
        { start: '2025-04-18', type: 'break', title: 'Students go down', levels: 'B.Ed. Levels 100, 200 and 300' },
      ],
    },
    {
      id: 'second',
      label: 'Second Semester',
      pdf: 'https://fosco.edu.gh/degniboo/2025/06/FOSCO_20242025_ACADEMIC_CALENDERSECOND_SEMESTER.pdf',
      entries: [
        { start: '2025-06-25', type: 'workshop', title: 'Test-item development workshop for second semester courses' },
        { start: '2025-08-22', type: 'fees', title: 'Deadline for payment of second semester examination fees' },
        { start: '2025-09-06', end: '2025-09-13', type: 'exams', title: 'End-of-second-semester examinations', levels: 'B.Ed. Levels 100 and 400' },
        { start: '2025-09-14', end: '2025-09-20', type: 'exams', title: 'End-of-second-semester examinations', levels: 'B.Ed. Levels 200 and 300' },
        { start: '2025-10-28', type: 'results', title: 'UCC Affiliated Colleges of Education Board meeting on second semester results', levels: 'B.Ed. Levels 200 and 300' },
        { start: '2025-10-29', type: 'results', title: 'Publication of examination results', levels: 'B.Ed. Levels 200 and 300' },
        { start: '2025-11-07', type: 'results', title: 'Publication of first and second semester resit results', levels: 'B.Ed. Levels 100 and 400' },
      ],
    },
  ],
};

/* Programmes ------------------------------------------------------------------- */

export const PROGRAMMES = [
  {
    slug: 'primary-education',
    href: '/primary-education',
    name: 'Primary Education',
    award: 'Bachelor of Education (B.Ed.) Primary Education',
    image: '/media/2022/07/99A5072-e1658951297968.jpg',
    level: 'Primary school (Basic 1–6)',
    summary: 'For teachers who want to sharpen their teaching competencies in primary education.',
    intro: 'The Bachelor of Education (Primary Education) prepares teachers to give every learner — whatever their gender, social, cultural, linguistic or ethnic background — the chance to acquire the knowledge, skills, values and attitudes they need. It offers the methodology of each subject area to build on the experience teachers gain in the classroom.',
    rationale: 'Designed by the University of Cape Coast and its affiliated colleges, the programme helps teacher-trainees create authentic learning activities that help pupils learn how to learn and become independent lifelong learners. With the demand for learner-centred teaching, and the challenges many Ghanaian pupils face with functional literacy, numeracy and problem-solving, that goal matters more than ever.',
    tracks: [
      {
        title: 'Generalist teachers',
        text: 'Able to teach all the core subjects at primary level:',
        subjects: ['Basic Numeracy', 'Literacy', 'Integrated Science', 'Citizenship Education / Environmental & Social Studies'],
      },
      {
        title: 'Specialist teachers',
        text: 'Who also specialise in one subject at primary level:',
        subjects: ['English', 'Mathematics', 'Science', 'Ghanaian Language', 'ICT', 'Vocational Skills', 'Religious & Moral Education', 'Music & Dance', 'Physical Education', 'Citizenship Education / Environmental & Social Studies'],
      },
    ],
  },
  {
    slug: 'jhs-education',
    href: '/jhs-education',
    name: 'JHS Education',
    award: 'Bachelor of Education (B.Ed.) Junior High School Education',
    image: '/media/2021/12/jhs-teacher.jpg',
    level: 'Junior high school (JHS 1–3)',
    summary: 'Develop the teaching skills to help junior high school pupils learn independently and become lifelong learners.',
    intro: 'The Bachelor of Education (Junior High School Education) helps teacher-trainees create authentic learning activities that help junior high school pupils learn how to learn and become independent lifelong learners.',
    rationale: 'The programme develops competent teachers who focus on the processes and critical decisions involved in teaching, who are fluent in a range of teaching strategies, and who have deep subject knowledge — in keeping with the demand for learner-centred teaching in Ghana’s basic schools.',
    tracks: [
      {
        title: 'Specialist teachers',
        text: 'The programme trains specialist teachers for the junior high school in:',
        subjects: ['English Language', 'Mathematics', 'Science', 'French', 'Vocational Skills', 'Technical Skills', 'Religious & Moral Education', 'Social Studies', 'ICT', 'Physical Education', 'Agricultural Science', 'Ghanaian Language', 'Music & Dance'],
      },
    ],
  },
];

/** Goals shared by both programmes. */
export const PROGRAMME_GOALS = [
  'Become professional teachers equipped with the knowledge, pedagogical skills and disposition to guide pupils to meet their learning needs.',
  'Have a clear grasp of the intended outcomes of their teaching, so they can assess learning and give every pupil an equal opportunity.',
  'Build close working relationships between the College, the University and local schools through Supported Teaching in Schools (STS), for hands-on experience.',
];

/* Departments ------------------------------------------------------------------ */

/** Detail for each academic department, keyed by its page path. */
export const DEPARTMENT_INFO = {
  '/education-department': {
    image: '/media/2022/07/99A5186-1-scaled-e1658949775543.jpg',
    description: 'The Department of Education focuses on equipping student teachers with the modern professional practices of the teaching profession. Its Counselling Unit also provides support services to both staff and students.',
    courses: ['Special Needs Education', 'Assessment in Basic Schools', 'Introduction to Guidance & Counselling', 'Child & Adolescent Development & Learning'],
  },
  '/languages-department': {
    image: '/media/2022/07/99A5227-1-scaled-e1658948842965.jpg',
    description: 'The Department of Languages is made up of the English Unit and the Ghanaian Language Unit. It helps student teachers improve their English and Ghanaian Language competence, using participatory and group discussion methods for lesson delivery.',
    courses: ['Language & Linguistics', 'Phonetics & Phonology', 'Cultural Studies', 'Morphology'],
  },
  '/creative-arts-department': {
    image: '/media/2021/12/Lady-displaying-the-adowa-dance.jpg',
    description: 'The Department of Creative Arts offers training in Performing Arts and Visual Arts. It aims to help students develop academically, professionally and artistically, with a deep appreciation for ethical storytelling and artistic integrity.',
    courses: ['Performing Arts', 'Visual Arts'],
  },
  '/social-sciences-department': {
    image: '/media/2022/07/99A5225-scaled-e1658946321859.jpg',
    description: 'The Department of Social Sciences offers training in Liberal Arts, History, Psychology and Social Studies, moulding students academically, professionally and morally to function effectively in the communities they serve.',
    courses: ['Liberal Arts', 'History', 'Psychology', 'Social Studies'],
  },
  '/mathematics-ict': {
    image: '/media/2022/07/99A5198-1-e1658949156324.jpg',
    description: 'The Department focuses on Mathematics and ICT Education: general and special mathematics, methods of teaching mathematics, and computer education — preparing student teachers to meet national and global trends in education.',
    courses: ['Statistics & Probability', 'Mathematics Investigation', 'ICT Integration in Education', 'Fundamentals of ICT Education'],
  },
  '/science-department': {
    image: '/media/2022/07/99A5245-1.jpg',
    description: 'The Department teaches concepts through a practical-oriented approach, consolidating what students learned in integrated science at SHS and equipping them with the skills and methods to teach science at the basic level.',
    courses: ['Biology', 'Physics', 'Chemistry', 'Physical Education'],
  },
  '/vocational-skills-department': {
    image: '/media/2022/07/99A5267-1-scaled-e1658950399983.jpg',
    description: 'The Department equips student teachers with the knowledge, skills and attitude to teach vocational courses in a professional, practical way in basic schools.',
    courses: ['Basic Design', 'Meal Measurement', 'Sociology of the Family', 'Family Resource Management'],
  },
};

/* Supported Teaching in Schools ------------------------------------------------ */

/*
 * Supported Teaching in Schools (STS) is the school-based strand of the
 * four-year B.Ed. Structure follows the national B.Ed. curriculum framework;
 * confirm local details (placement weeks, partner schools, contacts) with the
 * College's STS coordinator before publishing changes.
 */
export const STS = {
  intro:
    'Supported Teaching in Schools (STS) is where student teachers learn to teach by teaching. From the first year to the last, every FOSCO student spends time in partner basic schools, guided by an experienced classroom mentor and a College link lecturer, so that theory from the lecture room is tested in real classrooms.',
  facts: [
    { label: 'Runs through', value: 'All 4 years' },
    { label: 'Placed in', value: 'Partner basic schools' },
    { label: 'Supported by', value: 'Mentor + link lecturer' },
    { label: 'Evidence', value: 'Teaching portfolio' },
  ],
  years: [
    {
      year: 'Year 1',
      title: 'Beginning teaching',
      focus: 'Observe and understand',
      text: 'Short visits to partner schools to observe how pupils learn, how classrooms are organised and how experienced teachers plan and manage lessons.',
      tasks: ['Structured classroom observation', 'Reflective journal', 'Getting to know the school community'],
    },
    {
      year: 'Year 2',
      title: 'Developing teaching',
      focus: 'Assist and co-teach',
      text: 'Students begin to plan and teach parts of lessons and small groups alongside their mentor, trying out strategies learned at College.',
      tasks: ['Co-planning with a mentor', 'Teaching small groups and lesson segments', 'Feedback after observed lessons'],
    },
    {
      year: 'Year 3',
      title: 'Embedding teaching',
      focus: 'Teach with support',
      text: 'Students take responsibility for planning, teaching and assessing whole lessons in their subject or phase, with regular mentor and lecturer observation.',
      tasks: ['Full lessons, planned and assessed', 'Inclusive and differentiated practice', 'Building the teaching portfolio'],
    },
    {
      year: 'Year 4',
      title: 'Extended teaching',
      focus: 'Teach as a professional',
      text: 'An extended placement in one partner school, teaching a class much as a newly qualified teacher would, and completing a classroom-based action research project.',
      tasks: ['Extended school placement', 'Action research project', 'Final portfolio and assessment'],
    },
  ],
  roles: [
    {
      icon: 'cap',
      title: 'Student teacher',
      text: 'Plans, teaches, reflects and keeps a professional portfolio of lessons, feedback and evidence of growth.',
    },
    {
      icon: 'users',
      title: 'Mentor',
      text: 'An experienced teacher in the partner school who models practice, observes lessons and gives day-to-day feedback.',
    },
    {
      icon: 'book',
      title: 'Link lecturer',
      text: 'A College lecturer who visits the school, connects coursework to classroom practice and moderates assessment.',
    },
    {
      icon: 'building',
      title: 'Partner school',
      text: 'Hosts student teachers, releases mentors for training and works with the College on pupils’ learning.',
    },
  ],
  assessment: [
    'Lesson observations by the mentor and link lecturer, with written feedback.',
    'A professional teaching portfolio built up across all four years.',
    'Reflective journals linking classroom experience to College courses.',
    'A Year 4 action research project on a real classroom question.',
  ],
};
