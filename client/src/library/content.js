// Fixed copy for the library site. College facts come from the archived Library
// and Library Policy pages (data/pages.json: `library`, `library-policy`), with
// one exception: the library is the FOSCO Library. It is not named after anyone,
// whatever the archived policy says. No invented holdings figures or subscriptions.
// Anything the librarians change week to week lives in the dashboard.

import { to } from './base.js';

export const LIBRARY = {
  name: 'FOSCO Library',
  short: 'FOSCO Library',
  college: 'Foso College of Education',
};

/** The library's own menu. */
export const LIB_NAV = [
  { label: 'Home', href: to('/') },
  {
    label: 'Find Materials',
    children: [
      { label: 'Books Catalogue', href: to('/catalogue'), icon: 'search' },
      { label: 'Past Questions', href: to('/past-questions'), icon: 'file' },
      { label: 'Project Works', href: to('/project-works'), icon: 'cap' },
      { label: 'New Arrivals', href: to('/new-arrivals'), icon: 'bell' },
    ],
  },
  {
    label: 'Services',
    children: [
      { label: 'Online Resources', href: to('/online-resources'), icon: 'globe' },
      { label: 'Borrow a Book', href: to('/borrow'), icon: 'book' },
      { label: 'E-Library', href: to('/e-library'), icon: 'monitor' },
      { label: 'Research Help', href: to('/research-help'), icon: 'help' },
    ],
  },
  {
    label: 'About',
    children: [
      { label: 'About the Library', href: to('/about'), icon: 'flag' },
      { label: 'Our Staff', href: to('/staff'), icon: 'users' },
      { label: 'Library Rules', href: to('/policy'), icon: 'shield' },
      { label: 'FAQs', href: to('/faqs'), icon: 'help' },
    ],
  },
  { label: 'News & Posts', href: to('/news') },
];

/** Search boxes on the home page. The first searches our own catalogue. */
export const SEARCH_TARGETS = [
  { id: 'catalogue', label: 'Catalogue', placeholder: 'Title, author, subject or ISBN' },
  { id: 'past-questions', label: 'Past Questions', placeholder: 'Course code or course title' },
  { id: 'project-works', label: 'Project Works', placeholder: 'Topic, author or keyword' },
  { id: 'scholar', label: 'Google Scholar', placeholder: 'Scholarly articles and books', url: 'https://scholar.google.com/scholar?q=' },
];

export const MISSION = [
  'Provide quality customer service',
  'Select, organise and maintain a quality library collection',
  'Offer access to information resources regardless of format or location',
  'Teach efficient information retrieval and the critical use of resources',
  'Promote intellectual integrity and freedom of inquiry',
];

export const VISION =
  'To be a centre of excellence for quality information delivery for teacher education in Ghana.';

export const POLICY_MISSION =
  'To provide quality information that helps train competent professional teachers for basic schools in Ghana, and to support teaching, learning and research with the best resources, online and offline.';

/** Collections and spaces from the Library Policy (section 1.6 and the conduct rules). */
export const SERVICES = [
  { icon: 'book', title: 'Borrow a book', text: 'Request a book online and collect it at the desk.', href: to('/borrow') },
  { icon: 'file', title: 'Past questions', text: 'Past examination papers, by course and year.', href: to('/past-questions') },
  { icon: 'cap', title: 'Project works', text: 'Earlier students’ project works, for reference.', href: to('/project-works') },
  { icon: 'search', title: 'Literature searches', text: 'Tell us your topic and we gather sources for you.', href: to('/ask?type=literature-search') },
  { icon: 'globe', title: 'Online Resources', text: 'Free databases, e-books and journals.', href: to('/online-resources') },
  { icon: 'monitor', title: 'E-Library', text: 'Computers in the library for research and assignments.', href: to('/e-library') },
  { icon: 'help', title: 'Help & orientation', text: 'Help finding, using and citing information.', href: to('/research-help') },
];

/** Check-out limits (Library Policy 3.1). */
export const LOAN_LIMITS = [
  { who: 'Students', limit: '2 books' },
  { who: 'Teaching & administrative staff', limit: '3 books' },
  { who: 'Research fellows & visiting scholars', limit: '3 books' },
  { who: 'Alumni & visitors', limit: 'Reading in the library only' },
];

/*
 * Borrowing rules (Library Policy 3.2–3.7). The policy gives both one and two
 * weeks as the loan period; 3.5 (one week) is the more specific rule, so it is
 * the one shown. Confirm with the Librarian.
 */
export const BORROWING = [
  { icon: 'calendar', title: 'Loan period', text: 'One week. Staff may keep books longer, subject to recall.' },
  { icon: 'arrowRight', title: 'Renewals', text: 'In person, if no one else has requested the book.' },
  { icon: 'alert', title: 'Overdue & lost books', text: 'Overdue books are fined. Lost books are paid for or replaced.' },
  { icon: 'check', title: 'Clearance', text: 'Needed to register each semester and to collect certificates.' },
];

/** The conduct rules every patron is asked to keep (Library Policy 2.5), condensed. */
export const RULES = [
  'Carry your College ID card. You need it to enter and to borrow.',
  'Leave bags at the entrance.',
  'Show your books and files for inspection when you leave.',
  'Leave books you have used on the table, not back on the shelf.',
  'Keep the reading areas silent. Use the Discussion Room for group work.',
  'Phones on silent. No food, drinks or smoking.',
  'Do not mark or damage library materials.',
  'Visitors need the Librarian’s permission and an ID.',
];

/** APA 7th edition, the style most teacher-education programmes ask for. */
export const CITATION_EXAMPLES = [
  {
    kind: 'Book',
    example: 'Hattie, J. (2009). Visible learning: A synthesis of over 800 meta-analyses relating to achievement. Routledge.',
  },
  {
    kind: 'Journal article',
    example: 'Black, P., & Wiliam, D. (1998). Assessment and classroom learning. Assessment in Education: Principles, Policy & Practice, 5(1), 7–74. https://doi.org/10.1080/0969595980050102',
  },
  {
    kind: 'Web page',
    example: 'National Council for Curriculum and Assessment. (2019). Primary school curriculum. NaCCA. https://nacca.gov.gh/',
  },
];

export const RESEARCH_STEPS = [
  { title: 'Define your topic', text: 'Turn it into a question and list its key words.' },
  { title: 'Search', text: 'Start with the catalogue and project works, then ERIC and Google Scholar.' },
  { title: 'Evaluate', text: 'Who wrote it, when, and on what evidence?' },
  { title: 'Cite', text: 'Record every reference as you read. Zotero can do it for you.' },
];

export const REQUEST_TYPES = [
  { id: 'question', label: 'Question', icon: 'help' },
  { id: 'literature-search', label: 'Literature search', icon: 'search' },
  { id: 'suggest-purchase', label: 'Suggest a book', icon: 'plus' },
  { id: 'room-booking', label: 'Discussion Room', icon: 'users' },
  { id: 'renewal', label: 'Renewal', icon: 'calendar' },
];

export const REQUEST_LABELS = Object.fromEntries(REQUEST_TYPES.map((t) => [t.id, t.label]));
