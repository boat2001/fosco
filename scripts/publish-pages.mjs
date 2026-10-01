// Commit portable page content so static hosting does not depend on SQLite or .scrape.
// Run after extract-content.mjs; the source HTML is the College's archived website.
import fs from 'node:fs';
import path from 'node:path';
import { DEPARTMENTS } from '../client/src/data/site.js';

const root = process.cwd();
const mediaRoot = path.join(root, 'client/public/media');
const media = new Map();
function index(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) index(file);
    else media.set(entry.name.toLowerCase(), '/media/' + path.relative(mediaRoot, file).replaceAll('\\', '/'));
  }
}
index(mediaRoot);
const decorative = (src) => /shape_\d+|pagetitle|logo|site-icon|favicon|dummy|placeholder|ajax-loader|avatar|pattern/i.test(src);
function image(src = '') {
  if (!src || decorative(src)) return '';
  if (!src.startsWith('/media/')) return '';
  if (fs.existsSync(path.join(root, 'client/public', decodeURIComponent(src)))) return src;
  const basename = path.posix.basename(src).replace(/-[a-z0-9]{25,}(\.[^.]+)$/i, '$1');
  return media.get(basename.toLowerCase()) || '';
}
const retiredLinks = new Map([['/faqs/', ''], ['/services/', '/departments']]);
const documents = new Map([
  ['https://bit.ly/45hchsc', '/documents/calendar-2024-2025-first-semester.pdf'],
  ['https://bit.ly/443LXPU', '/documents/calendar-2024-2025-second-semester.pdf'],
  ['https://bit.ly/3WngfJe', '/documents/fosco-prospectus.pdf'],
  ['https://shorturl.at/kNpFJ', '/documents/fees-2024-2025.pdf'],
]);
const documentSources = new Map([
  ['https://bit.ly/45hchsc', 'https://fosco.edu.gh/degniboo/2025/06/FOSCO_20242025_ACADEMIC_CALENDERFIRST_SEMESTER.pdf'],
  ['https://bit.ly/443LXPU', 'https://fosco.edu.gh/degniboo/2025/06/FOSCO_20242025_ACADEMIC_CALENDERSECOND_SEMESTER.pdf'],
  ['https://bit.ly/3WngfJe', 'https://fosco.edu.gh/degniboo/2022/12/fosco_prospectus.pdf'],
  ['https://shorturl.at/kNpFJ', 'https://fosco.edu.gh/degniboo/2025/06/FOSO-COLLEGE-OF-EDUCATION-2024_25-FEES.pdf'],
]);
function link(href = '') {
  const localDocument = documents.get(href);
  if (localDocument && fs.existsSync(path.join(root, 'client/public', localDocument))) return localDocument;
  if (documentSources.has(href)) return documentSources.get(href);
  if (retiredLinks.has(href)) return retiredLinks.get(href);
  if (/^\/(?:category\/|[^/]+\/#respond)/.test(href)) return '/news';
  if (/^\/team\//.test(href)) return ''; // Retired profiles redirect to the old homepage.
  if (href === '#') return 'https://admission.coeportal.edu.gh/';
  return href;
}
const pages = JSON.parse(fs.readFileSync('.scrape/content/pages.json', 'utf8'))
  .filter((page) => page.slug !== 'home' && !page.slug.includes('__') &&
    !['events', 'news', 'gallery', 'contact-us'].includes(page.slug) &&
    !page.slug.includes('#') && !/training|congregation|donates|examination-ends|launched|strategic-plan/.test(page.slug))
  .map((page) => ({
    ...page,
    hero: { title: page.hero?.title || page.title, image: image(page.hero?.image) },
    source: 'https://fosco.edu.gh' + page.path,
    blocks: page.blocks.map((block) => {
      const next = { ...block };
      if (next.src) next.src = image(next.src);
      if (next.image) next.image = image(next.image);
      if (next.href) next.href = link(next.href);
      if (next.members) next.members = next.members.map((member) => ({ ...member, image: image(member.image) }));
      const html = (value) => value.replace(/href="([^"]*)"/g, (_, href) => `href="${link(href) || '/contact-us'}"`)
        .replace(/>https:\/\/bit\.ly\/3IvQukb<\/a>/g, '>Open the 2024/2025 fee schedule</a>');
      if (next.html) next.html = html(next.html);
      if (next.items) next.items = next.items.map((item) => ({ ...item, html: html(item.html) }));
      return next;
    }).filter((block) => block.type !== 'image' || block.src),
  }));

const counselling = pages.find((page) => page.slug === 'counselling');
const departments = pages.find((page) => page.slug === 'departments');
const programmes = pages.find((page) => page.slug === 'academic-programmes');
programmes.blocks.find((block) => block.href === '/jhs-education/').description =
  'Develop the teaching skills to help junior high school pupils learn independently and become lifelong learners.';
departments.blocks = [
  { type: 'sectionHeading', eyebrow: 'Teaching and learning', text: 'Our academic departments' },
  ...DEPARTMENTS.map((department) => ({ type: 'infoBox', title: department.name, description: department.summary, href: department.href })),
];
counselling.description = 'Find the right contact for student guidance and counselling enquiries at FOSCO.';
counselling.blocks = [
  { type: 'sectionHeading', eyebrow: 'Student support', text: 'Guidance and counselling enquiries' },
  { type: 'richText', html: '<p>If you need guidance with your studies, adjusting to college life or a personal concern, contact the College to ask for the appropriate student support contact.</p>' },
  { type: 'infoBox', title: 'Speak to the College', description: 'Call +233 303-981-273 and ask to be directed to the appropriate office.', href: 'tel:+233303981273' },
  { type: 'infoBox', title: 'Send an enquiry', description: 'Use the contact page to request guidance on who to speak to. You can keep your initial enquiry brief.', href: '/contact-us' },
  { type: 'sectionHeading', text: 'Useful places to start' },
  { type: 'infoBox', title: 'Student handbook', description: 'Read the College handbook and student guidance.', href: '/student_handbook' },
  { type: 'infoBox', title: 'Campus life', description: 'Explore the residential campus and its facilities.', href: '/campus-life' },
];
const handbook = pages.find((page) => page.slug === 'student_handbook');
handbook.description = 'Student guidance, College policies and how to request the FOSCO student handbook.';
handbook.blocks = [
  { type: 'sectionHeading', eyebrow: 'Student resources', text: 'Your guide to college life' },
  { type: 'richText', html: '<p>The student handbook is a starting point for understanding College life and expectations. The previous website did not provide a downloadable copy. Contact the College to request the latest handbook for your academic year.</p>' },
  { type: 'button', text: 'Request the student handbook', href: '/contact-us' },
  { type: 'sectionHeading', text: 'Explore student information' },
  { type: 'infoBox', title: 'College policies', description: 'Read the published guidance on assessment, conduct, inclusion, ICT and library use.', href: '/policies' },
  { type: 'infoBox', title: 'Campus life', description: 'Find out about the residential campus and its facilities.', href: '/campus-life' },
  { type: 'infoBox', title: 'Guidance and counselling', description: 'Find the right contact for student support enquiries.', href: '/counselling' },
  { type: 'infoBox', title: 'Academic calendar', description: 'View recovered semester calendars and confirm current dates with the College.', href: '/academic-calendar' },
  { type: 'infoBox', title: 'Fees schedule', description: 'View the published fee documents, labelled by academic year.', href: '/fees-schedule' },
  { type: 'infoBox', title: 'College noticeboard', description: 'Check notices and announcements from the College.', href: '/notices' },
];
pages.push({ slug: 'faqs', path: '/faqs/', title: 'Frequently asked questions', hero: { title: 'Frequently asked questions' }, source: 'https://fosco.edu.gh/', description: 'Quick answers and links for studying at Foso College of Education.', blocks: [
  { type: 'sectionHeading', eyebrow: 'Find your next step', text: 'Studying at FOSCO' },
  { type: 'accordion', items: [
    { title: 'Which programmes can I study?', html: '<p>Explore <a href="/primary-education">Primary Education</a> and <a href="/jhs-education">JHS Education</a> on the <a href="/academic-programmes">academic programmes page</a>.</p>' },
    { title: 'Where do I find admission requirements?', html: '<p>Visit <a href="/admission-to-foso-college-of-education">Admissions</a> for requirements and application guidance. Contact the College to confirm arrangements for the intake you are applying for.</p>' },
    { title: 'Where can I find fees and term dates?', html: '<p>The <a href="/fees-schedule">fees schedule</a> and <a href="/academic-calendar">academic calendar</a> include the documents recovered from the old website. Check the academic year on each document and confirm current information with the College.</p>' },
    { title: 'Where can I find student rules and guidance?', html: '<p>Read the <a href="/student_handbook">student handbook</a> and <a href="/policies">College policies</a>. For an enquiry, use the <a href="/contact-us">contact page</a>.</p>' },
  ] },
] });
fs.writeFileSync('client/src/data/pages.json', JSON.stringify(pages, null, 2) + '\n');
console.log(`Published ${pages.length} portable content pages.`);
const news = JSON.parse(fs.readFileSync('.scrape/content/news.json', 'utf8')).map((post) => ({
  ...post, image: image(post.image), gallery: [...new Set((post.gallery || []).map(image).filter(Boolean))],
})).sort((a, b) => b.date.localeCompare(a.date));
const gallery = JSON.parse(fs.readFileSync('.scrape/content/gallery.json', 'utf8'))
  .map((photo, index) => ({ ...photo, src: image(photo.src), id: index + 1 }))
  .filter((photo) => photo.src);
fs.writeFileSync('client/src/data/public-content.json', JSON.stringify({ news, gallery }, null, 2) + '\n');
console.log(`Published ${news.length} archived articles and ${gallery.length} gallery photos.`);
