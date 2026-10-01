import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse } from 'node-html-parser';
import { NAV, FOOTER_LINKS, DEPARTMENTS, CAMPUS_HIGHLIGHTS, STUDENT_GUIDE } from '../client/src/data/site.js';

const pages = JSON.parse(fs.readFileSync('client/src/data/pages.json', 'utf8'));
const publicContent = JSON.parse(fs.readFileSync('client/src/data/public-content.json', 'utf8'));
const routes = new Set(['/', '/portal', '/notices', '/news', '/events', '/gallery', '/contact-us', ...pages.map((page) => '/' + page.slug)]);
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
for (const item of [...NAV.flatMap((item) => item.children || [item]), ...FOOTER_LINKS, ...DEPARTMENTS, ...CAMPUS_HIGHLIGHTS, ...STUDENT_GUIDE]) checkLink(item.href, 'navigation');
for (const article of publicContent.news) {
  assert.ok(article.body.length, `Empty article: ${article.slug}`);
  checkImage(article.image, article.slug);
  article.gallery.forEach((src) => checkImage(src, article.slug));
}
publicContent.gallery.forEach((photo) => checkImage(photo.src, 'gallery'));
assert.equal(pages.find((page) => page.slug === 'departments').blocks.filter((block) => block.type === 'infoBox').length, 7);
assert.equal(pages.find((page) => page.slug === 'academic-programmes').blocks.filter((block) => block.type === 'infoBox').length, 2);
for (const slug of ['admission-policy', 'assessment-policy', 'code-of-conduct-policy', 'finance-policy', 'gender-and-inclusion-policy', 'health-safety-policy', 'i-c-t-policy', 'library-policy']) {
  assert.ok(pages.find((page) => page.slug === slug)?.blocks.some((block) => block.type === 'accordion' && block.items.length), `Missing policy: ${slug}`);
}
console.log(`Verified ${pages.length} pages, all navigation and resource links, ${publicContent.news.length} articles and ${publicContent.gallery.length} gallery photos.`);
