// Alumni page copy. Facts here come from the College's own history pages
// (data/site.js TIMELINE and the Halls page) — keep it that way: no invented
// membership numbers or notable-alumni claims until the Association supplies them.

export const ALUMNI_HALLS = ['Obiri Yeboah Hall', 'Aboabo Hall', 'Quayson Hall', 'Essah Hall'];

/** Suggestions only — the field accepts anything, since programmes changed over 60 years. */
export const ALUMNI_PROGRAMMES = [
  "Certificate 'A' (Post-Middle)",
  "Certificate 'A' (Post-Secondary)",
  "Certificate 'A' (4-Year)",
  'Specialist — Agricultural Science',
  'Specialist — Mathematics & Science',
  'Diploma in Basic Education',
  'Bachelor of Education (B.Ed.)',
];

export const ALUMNI_FACTS = [
  { value: '1965', label: 'First intake of 240 students' },
  { value: '60+', label: 'Years of trained teachers' },
  { value: '4', label: 'Halls named on alumni proposal' },
];

export const ALUMNI_BENEFITS = [
  {
    icon: 'bell',
    title: 'Hear it first',
    text: 'Reunions, homecomings, anniversaries and College news, sent straight to you instead of lost in a group chat.',
  },
  {
    icon: 'users',
    title: 'Find your year group',
    text: 'We connect you with classmates by year of completion and hall, so reunions are easier to organise.',
  },
  {
    icon: 'cap',
    title: 'Shape the next teachers',
    text: 'Mentor trainees, host them on teaching practice, or give a career talk on what the classroom is really like.',
  },
  {
    icon: 'flag',
    title: 'A voice in the College',
    text: 'Alumni proposed the names our four halls now carry. Registered members are consulted on what comes next.',
  },
];

/** "Ways to give back" — each opens the register form with that interest ticked. */
export const ALUMNI_WAYS = [
  {
    id: 'mentor',
    icon: 'chat',
    title: 'Mentor a trainee',
    text: 'Guide a student teacher through placement and their first year in the classroom.',
  },
  {
    id: 'speak',
    icon: 'megaphone',
    title: 'Speak or host',
    text: 'Give a career talk on campus, or welcome trainees to your school for teaching practice.',
  },
  {
    id: 'scholarship',
    icon: 'wallet',
    title: 'Support a student',
    text: 'Contribute, alone or with your year group, towards fees and bursaries for students in need.',
  },
  {
    id: 'project',
    icon: 'building',
    title: 'Back a project',
    text: 'Help with the library, ICT, halls and other facilities your year group wants to leave behind.',
  },
];

export const ALUMNI_INTERESTS = [
  { id: 'reunions', label: 'Reunions & events' },
  { id: 'mentor', label: 'Mentoring trainees' },
  { id: 'speak', label: 'Career talks / hosting' },
  { id: 'scholarship', label: 'Supporting students' },
  { id: 'project', label: 'College projects' },
  { id: 'rep', label: 'Being my year-group rep' },
];

export const ALUMNI_FAQ = [
  {
    q: 'Who counts as FOSCO alumni?',
    a: 'Anyone who studied at Foso College of Education — including Foso Training College — on any programme: Certificate ‘A’, specialist, Diploma or B.Ed. If you passed through, you belong here.',
  },
  {
    q: 'How will my details be used?',
    a: 'Only by the College to keep in touch with you about alumni news, events and opportunities. We do not publish your details or share them with third parties.',
  },
  {
    q: 'I changed my phone number or email. What do I do?',
    a: 'Fill in the register form again with your new details and the same name and year. We keep the most recent entry.',
  },
  {
    q: 'Can my year group plan a reunion on campus?',
    a: 'Yes. Register, tick “Reunions & events” and “Being my year-group rep”, and the College will get in touch to help with dates and logistics.',
  },
  {
    q: 'How do I request a certificate or transcript?',
    a: 'Those are handled by the College administration, not the alumni register. Email info@fosco.edu.gh or call +233 303-981-273.',
  },
];

/*
 * MOCK DATA — placeholder profiles to show the layout. These are not real
 * people. Replace with confirmed alumni (with their consent) before launch.
 * Add  photo: '/media/alumni/name.jpg'  (square, ~600px) to show a portrait;
 * without one, the card shows the person's initials.
 */
export const NOTABLE_ALUMNI = [
  {
    name: 'Dr. Akosua Mensah',
    role: 'Director of Basic Education, Central Region',
    year: 1992,
    programme: "Certificate 'A' (Post-Secondary)",
  },
  {
    name: 'Kwame Asante-Boateng',
    role: 'Headmaster, Assin Fosu Model JHS',
    year: 2004,
    programme: 'Diploma in Basic Education',
  },
  {
    name: 'Hon. Esi Owusu-Ansah',
    role: 'Member of Parliament & former classroom teacher',
    year: 1987,
    programme: "Certificate 'A' (Post-Middle)",
  },
  {
    name: 'Yaw Darko',
    role: 'Founder, ReadGhana literacy initiative',
    year: 2011,
    programme: 'Diploma in Basic Education',
  },
  {
    name: 'Prof. Abena Kyei',
    role: 'Professor of Mathematics Education',
    year: 1996,
    programme: 'Specialist — Mathematics & Science',
  },
  {
    name: 'Efua Quartey',
    role: 'National Best Teacher Award winner',
    year: 2019,
    programme: 'Bachelor of Education (B.Ed.)',
  },
];
