// Student life content: halls, SRC, fees, clubs, support and downloads.
// Facts and figures come from the archived fosco.edu.gh pages unless noted.
// Lists marked "confirm" are general descriptions the College should check
// against its own records before relying on them.

import { ADMISSIONS, LIBRARY_URL } from './site.js';
import { CALENDAR } from './academics.js';

/* Halls ---------------------------------------------------------------------- */

export const HALLS = {
  image: '/media/2022/07/99A5028-scaled.jpg',
  // Current hall names and colours confirmed by the College.
  halls: [
    { name: 'Obiri Yeboah', colours: 'Green and white', primary: '#15803d', secondary: '#ffffff', info: 'One of FOSCO’s four residential communities, supporting student welfare, leadership and life on campus.', president: null, lecturer: null },
    { name: 'Aboabo', colours: 'Yellow and black', primary: '#facc15', secondary: '#111111', info: 'One of FOSCO’s four residential communities, supporting student welfare, leadership and life on campus.', president: null, lecturer: null },
    { name: 'Quayson', colours: 'Red and white', primary: '#dc2626', secondary: '#ffffff', info: 'One of FOSCO’s four residential communities, supporting student welfare, leadership and life on campus.', president: null, lecturer: null },
    { name: 'Essah', colours: 'Blue and white', primary: '#2563eb', secondary: '#ffffff', info: 'One of FOSCO’s four residential communities, supporting student welfare, leadership and life on campus.', staff: [{ id: 'emmanuel-adjei', role: 'Hall Master' }], president: null },
  ],
  facilities: [
    { icon: 'bed', title: 'Two residential blocks', text: 'Separate residential blocks for men and women, divided into the College’s four halls.' },
    { icon: 'book', title: 'Library & computer lab', text: 'A well-stocked library and a well-equipped computer lab for research and private study.' },
    { icon: 'users', title: 'Learning support', text: 'Teaching Assistants help students with areas they find difficult, with extra classes by arrangement.' },
    { icon: 'heart', title: 'Approachable staff', text: 'Friendly lecturers who are available for academic and personal questions.' },
  ],
};

/* SRC ------------------------------------------------------------------------ */

export const SRC = {
  image: '/media/2022/07/99A4987-scaled.jpg',
  // Populate with { name, role, image } when the College publishes the roster.
  executives: [],
  roles: [
    { icon: 'chat', title: 'Student voice', text: 'Represents students’ views and concerns to College management through the Students’ Affairs office.' },
    { icon: 'heart', title: 'Welfare', text: 'Works on student welfare in the halls, dining and campus facilities.' },
    { icon: 'music', title: 'Campus life', text: 'Organises social, cultural and sporting activities across the academic year.' },
    { icon: 'flag', title: 'Leadership', text: 'Gives students experience of leadership, organisation and public service — skills every teacher needs.' },
  ],
  // How a student concern travels through the council.
  steps: [
    { icon: 'chat', title: 'Raise it', text: 'Speak to an SRC executive or your hall executives, or write it down through Report a concern.' },
    { icon: 'users', title: 'The SRC takes it up', text: 'Executives carry student concerns to College management through the Students’ Affairs office.' },
    { icon: 'bell', title: 'Hear back', text: 'Outcomes, meetings and SRC announcements are posted on the College noticeboard.' },
  ],
  // Confirm: the offices on the current SRC constitution.
  offices: ['President', 'Vice President', 'General Secretary', 'Women’s Commissioner', 'Financial Secretary', 'Treasurer',  'Public Relations Officer'],
};

/* Fees --------------------------------------------------------------------------- */

const [firstSemester, secondSemester] = CALENDAR.semesters;
const feeDeadline = (semester) => semester.entries.find((e) => e.type === 'fees')?.start;

export const FEES = {
  year: '2024/2025',
  schedulePdf: 'https://fosco.edu.gh/degniboo/2025/06/FOSO-COLLEGE-OF-EDUCATION-2024_25-FEES.pdf',
  items: [
    {
      icon: 'file',
      title: 'Application voucher',
      amount: ADMISSIONS.fee,
      when: 'Once, when you apply',
      who: 'All applicants',
      text: 'Paid to the Colleges of Education – Ghana account at Consolidated Bank Ghana, or by mobile money on *924*8#. It gives you the PIN to apply online.',
    },
    {
      icon: 'cap',
      title: 'Admission (freshers’) fees',
      when: 'On admission, before registration',
      who: 'Level 100',
      text: 'Your first-year fees, set out in the freshers’ section of the fee schedule. Level 100 students pay in full.',
    },
    {
      icon: 'building',
      title: 'Academic year fees',
      when: 'Every academic year, semester by semester',
      who: 'Levels 200 – 400',
      text: 'College fees for continuing students, set out in the continuing students’ section of the fee schedule.',
    },
    {
      icon: 'wallet',
      title: 'Examination fees',
      when: 'Every semester, before end-of-semester exams',
      who: 'All levels',
      text: 'Paid each semester by the deadline in the academic calendar.',
      deadlines: [
        { label: 'First semester', date: feeDeadline(firstSemester) },
        { label: 'Second semester', date: feeDeadline(secondSemester) },
      ],
    },
  ],
  bank: [
    { label: 'Account name', value: 'Foso College of Education' },
    { label: 'Account number', value: '3021010046529601' },
    { label: 'Bank', value: 'Agricultural Development Bank (ADB)' },
    { label: 'Branch', value: 'Assin Foso' },
  ],
  plan: [
    { levels: 'Level 100 and 400', rule: 'Pay all fees in full, together with any outstanding arrears.' },
    { levels: 'Level 200 and 300', rule: 'Clear all outstanding arrears, then pay at least 50% of the semester’s fees.' },
  ],
};

/* Clubs and societies --------------------------------------------------------------- */

export const CLUBS_IMAGE = '/media/2022/07/99A5267-2-scaled.jpg';

export const CLUBS_STEPS = [
  { icon: 'search', title: 'Find a club', text: 'Browse the groups below, or watch the noticeboard for club fairs, auditions and trials.' },
  { icon: 'chat', title: 'Ask to join', text: 'Speak to the SRC or the Students’ Affairs office, who will put you in touch with the club’s leaders.' },
  { icon: 'plus', title: 'Start your own', text: 'Have an idea for a new club or society? The SRC and Students’ Affairs can help you set it up.' },
];

// Confirm: the clubs currently registered with Students' Affairs.
export const CLUBS = [
  {
    icon: 'heart',
    title: 'Religious fellowships',
    text: 'Fellowships and associations where students worship, study and serve together.',
    examples: ['Christian fellowships', 'Muslim students’ association', 'Choir'],
  },
  {
    icon: 'chat',
    title: 'Academic & debate',
    text: 'Clubs that build the confidence and subject knowledge good teachers need.',
    examples: ['Debate club', 'Science & mathematics club', 'ICT club', 'Writers’ & readers’ club'],
  },
  {
    icon: 'music',
    title: 'Culture & performing arts',
    text: 'Music, drama and dance, drawing on the College’s Creative Arts Department.',
    examples: ['Cultural troupe', 'Drama club', 'Music & dance'],
  },
  {
    icon: 'trophy',
    title: 'Sports',
    text: 'Teams that train on campus and compete against other colleges.',
    examples: ['Football', 'Athletics', 'Volleyball', 'Handball', 'Table tennis'],
  },
  {
    icon: 'globe',
    title: 'Service & community',
    text: 'Groups that serve the College and the Assin Fosu community.',
    examples: ['Red Cross', 'Environmental club', 'Peer educators'],
  },
  {
    icon: 'flag',
    title: 'Associations',
    text: 'Groups that bring students together by home region, language or interest.',
    examples: ['Regional associations', 'Language associations'],
  },
];

/* Support ---------------------------------------------------------------------------- */

export const COUNSELLING = {
  image: '/media/2022/07/99A5086-scaled.jpg',
  // From the counsellor's own staff profile.
  focus: 'His work focuses on helping students and young people in the area of academic, personal-social and career adjustment and development.',
  steps: [
    { icon: 'phone', title: 'Reach out', text: 'Call the College, visit the Counselling Unit in Education Studies, or write to us through Report a concern.' },
    { icon: 'chat', title: 'Talk it through', text: 'Meet the counsellor in private. You choose what to share, and you can take it at your own pace.' },
    { icon: 'flag', title: 'Plan the next step', text: 'Together you agree on what would help, and the counsellor can follow up with you afterwards.' },
  ],
  faqs: [
    { q: 'Is what I say kept private?', a: 'Yes. Conversations with a counsellor are confidential.' },
    { q: 'Who can use the service?', a: 'The Counselling Unit supports both students and staff of the College.' },
    { q: 'Where do I find the counsellor?', a: 'The Counselling Unit is based in the Department of Education Studies.' },
    { q: 'What if I would rather not talk face to face?', a: 'Use Report a concern to write it down instead. Your name and email are optional; a phone number lets the counsellor follow up safely.' },
  ],
  areas: [
    { icon: 'book', title: 'Academic', text: 'Study habits, workload, examination stress and planning your courses.' },
    { icon: 'heart', title: 'Personal & emotional', text: 'Homesickness, relationships, grief, anxiety, or simply needing to talk.' },
    { icon: 'cap', title: 'Career', text: 'Teaching subjects, postings and planning your professional future.' },
    { icon: 'building', title: 'College life', text: 'Settling into hall, managing money and adjusting to a residential campus.' },
  ],
};

export const CONCERN_TYPES = [
  'Academic matter',
  'Bullying or harassment',
  'Safety or security',
  'Hall or facilities (water, electricity, repairs)',
  'Health or welfare',
  'Discrimination',
  'Something else',
];

export const CONCERN_WORD_LIMIT = 300;

export const CONCERN_PLACES = [
  'Aboabo Hall',
  'Essah Hall',
  'Obiri Yeboah Hall',
  'Quayson Hall',
  'Administration Block',
  'Classroom or lecture hall',
  'College clinic',
  'Dining hall',
  'Library',
  'Sports field',
  'Other place on campus',
];

/* Downloads & links ---------------------------------------------------------------------- */

export const DOWNLOADS = [
  { title: `Fee schedule ${FEES.year}`, text: 'The full fee breakdown for freshers and continuing students.', href: FEES.schedulePdf, type: 'PDF' },
  { title: 'Student handbook', text: 'College life, student guidance and policies. Request the latest copy.', href: '/student_handbook', type: 'Guide' },
  { title: 'Academic calendar', text: 'Semester dates, examinations and fee deadlines.', href: '/academic-calendar', type: 'Dates' },
];

const libraryPage = (path) => LIBRARY_URL.replace(/\/$/, '') + '/' + path;

/** College policies, each on its own page; the library policy lives on the library site. */
export const POLICIES = [
  { title: 'Admission Policy', text: 'Who can enter the College and how applicants are selected.', href: '/admission-policy', icon: 'cap' },
  { title: 'Assessment Policy', text: 'How coursework, examinations and grading work.', href: '/assessment-policy', icon: 'check' },
  { title: 'Code of Conduct Policy', text: 'The standards of behaviour expected of every student.', href: '/code-of-conduct-policy', icon: 'shield' },
  { title: 'Finance Policy', text: 'Fees, payment plans and what happens with arrears.', href: '/finance-policy', icon: 'wallet' },
  { title: 'Gender & Inclusion Policy', text: 'Fair treatment and support for every student and member of staff.', href: '/gender-and-inclusion-policy', icon: 'users' },
  { title: 'Health & Safety Policy', text: 'Keeping the halls, classrooms and campus safe.', href: '/health-safety-policy', icon: 'heart' },
  { title: 'ICT Policy', text: 'Use of College computers, networks and online services.', href: '/i-c-t-policy', icon: 'monitor' },
  { title: 'Library Policy', text: 'Borrowing, conduct and use of the College library.', href: libraryPage('policy'), icon: 'book' },
];

/** What the student handbook covers, with where to read more now. */
export const HANDBOOK_TOPICS = [
  { label: 'College policies', text: 'Assessment, conduct, inclusion, ICT and library use.', href: '/policies', icon: 'shield' },
  { label: 'Halls & campus life', text: 'The residential campus and its facilities.', href: '/halls', icon: 'building' },
  { label: 'Guidance & counselling', text: 'Confidential support for students.', href: '/counselling', icon: 'heart' },
  { label: 'Academic calendar', text: 'Semester dates and deadlines.', href: '/academic-calendar', icon: 'calendar' },
  { label: 'Fees & tuition', text: 'What you pay, when, and how.', href: '/fees-and-tuition', icon: 'wallet' },
  { label: 'Noticeboard', text: 'Notices from College offices.', href: '/notices', icon: 'bell' },
];

export const USEFUL_LINKS = [
  { title: 'College library', text: 'Catalogue, past questions and online resources.', href: LIBRARY_URL, icon: 'book' },
  { title: 'Admission portal', text: 'Colleges of Education online application.', href: ADMISSIONS.portal, icon: 'cap' },
  { title: 'University of Cape Coast', text: 'The College’s affiliate university.', href: 'https://ucc.edu.gh', icon: 'globe' },
];
