import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse } from 'node-html-parser';
import { NAV, FOOTER_GROUPS, DEPARTMENTS, CAMPUS_HIGHLIGHTS, STUDENT_GUIDE } from '../client/src/data/site.js';
import { PEOPLE, MANAGEMENT, OFFICERS, ACADEMIC_STAFF, NON_ACADEMIC_STAFF, ACADEMIC_MEMORIAL } from '../client/src/data/people.js';
import { DEPARTMENT_INFO, PROGRAMMES } from '../client/src/data/academics.js';
import { HALLS } from '../client/src/data/students.js';

const pages = JSON.parse(fs.readFileSync('client/src/data/pages.json', 'utf8'));
const publicContent = JSON.parse(fs.readFileSync('client/src/data/public-content.json', 'utf8'));
const routes = new Set(['/', '/portal', '/notices', '/news', '/events', '/gallery', '/contact-us', '/academic-staff', '/non-academic-staff',
  '/halls', '/src', '/fees-and-tuition', '/clubs-and-societies', '/report-a-concern', '/downloads', ...pages.map((page) => '/' + page.slug)]);
const app = fs.readFileSync('client/src/App.jsx', 'utf8');
for (const [, path] of app.matchAll(/<Route path="([^":*]+)"/g)) routes.add('/' + path);
for (const hall of HALLS.halls) routes.add('/halls/' + hall.name.toLowerCase().replace(/\s+/g, '-'));
for (const id of ['solomon-essel-sam', 'edger-stephen-boadi', 'charles-yankson']) {
  assert.ok(ACADEMIC_MEMORIAL.retired.some((entry) => entry.id === id), `Missing retired staff: ${id}`);
  assert.ok(!ACADEMIC_STAFF.some((group) => group.members.some((entry) => entry.id === id)), `Retired staff still active: ${id}`);
}
assert.equal(pages.length, new Set(pages.map((page) => page.slug)).size, 'Duplicate page slug');
function checkLink(href, where) {
  if (!href || !href.startsWith('/') || href.startsWith('//')) return;
  if (href.startsWith('/documents/')) assert.ok(fs.existsSync('client/public' + href), `Missing document: ${href}`);
  else assert.ok(routes.has(href === '/' ? href : href.replace(/\/$/, '')), `Broken route: ${where} -> ${href}`);
}
function checkImage(src, where) {
  if (src?.startsWith('/media/')) assert.ok(fs.existsSync('client/public' + decodeURIComponent(src)), `Missing image: ${where} -> ${src}`);
}
for (const page of pages) {
  if (page.slug === 'international-relations') {
    assert.ok(app.includes('path="international-relations" element={<InternationalRelations'));
    assert.ok(fs.statSync('client/src/data/international-relations.json').size > 1000);
    continue;
  }
  assert.ok(page.blocks.some((block) => !['heading', 'sectionHeading', 'divider', 'image'].includes(block.type)), `No body content: ${page.slug}`);
  for (const block of page.blocks) {
    checkLink(block.href, page.slug);
    checkImage(block.src, page.slug);
    checkImage(block.image, page.slug);
    for (const member of block.members || []) checkImage(member.image, page.slug);
    for (const html of [block.html, ...(block.items || []).map((item) => item.html)].filter(Boolean)) {
      const root = parse(html);
      for (const anchor of root.querySelectorAll('a[href]')) checkLink(anchor.getAttribute('href'), page.slug);
      assert.equal(root.querySelectorAll('script,iframe,style').length, 0, `Unsafe markup: ${page.slug}`);
    }
  }
}
const flattenNav = (items) => items.flatMap((item) => [item, ...flattenNav(item.children || [])]);
for (const item of [...flattenNav(NAV), ...FOOTER_GROUPS.flatMap((group) => group.links), ...DEPARTMENTS, ...CAMPUS_HIGHLIGHTS, ...STUDENT_GUIDE]) checkLink(item.href, 'navigation');
for (const article of publicContent.news) {
  assert.ok(article.body.length, `Empty article: ${article.slug}`);
  checkImage(article.image, article.slug);
  article.gallery.forEach((src) => checkImage(src, article.slug));
}
publicContent.gallery.forEach((photo) => checkImage(photo.src, 'gallery'));
for (const [id, person] of Object.entries(PEOPLE)) checkImage(person.image, 'people:' + id);
const listed = [...MANAGEMENT, ...OFFICERS, ...[...ACADEMIC_STAFF, ...NON_ACADEMIC_STAFF].flatMap((group) => group.members)];
for (const entry of listed) assert.ok(PEOPLE[entry.id] || (entry.id.startsWith('unit-') && entry.name === 'Name to be confirmed'), `Unknown person in staff lists: ${entry.id}`);
for (const group of ACADEMIC_STAFF) checkLink(group.href, 'academic staff');
for (const [path, info] of Object.entries(DEPARTMENT_INFO)) { checkLink(path, 'departments'); checkImage(info.image, path); }
for (const programme of PROGRAMMES) { checkLink(programme.href, 'programmes'); checkImage(programme.image, programme.slug); }
checkImage(HALLS.image, 'halls');
assert.equal(pages.find((page) => page.slug === 'departments').blocks.filter((block) => block.type === 'infoBox').length, 7);
assert.equal(pages.find((page) => page.slug === 'academic-programmes').blocks.filter((block) => block.type === 'infoBox').length, 2);
for (const slug of ['admission-policy', 'assessment-policy', 'code-of-conduct-policy', 'finance-policy', 'gender-and-inclusion-policy', 'health-safety-policy', 'i-c-t-policy', 'library-policy']) {
  assert.ok(pages.find((page) => page.slug === slug)?.blocks.some((block) => block.type === 'accordion' && block.items.length), `Missing policy: ${slug}`);
}
console.log(`Verified ${pages.length} pages, all navigation and resource links, ${publicContent.news.length} articles and ${publicContent.gallery.length} gallery photos.`);
