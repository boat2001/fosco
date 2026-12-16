import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, translationUrl } from './translation.js';

test('public translation preserves the current page but excludes private URL data', () => {
  const target = new URL(translationUrl('https://fosco.edu.gh/news/welcome?email=visitor@example.com#token', 'fr'));
  assert.equal(target.origin, 'https://translate.google.com');
  assert.equal(target.searchParams.get('sl'), 'en');
  assert.equal(target.searchParams.get('tl'), 'fr');
  assert.equal(target.searchParams.get('u'), 'https://fosco.edu.gh/news/welcome');
});

test('English, unsupported languages and restricted routes do not create translation links', () => {
  for (const language of ['en', 'ar', 'hi', 'sw', 'invalid']) {
    assert.equal(translationUrl('https://fosco.edu.gh/', language), null);
  }
  for (const path of ['/admin', '/portal', '/library/admin/settings', '/howfar/app', '/adboard', '/lekcha', '/api/content']) {
    assert.equal(translationUrl(`https://fosco.edu.gh${path}`, 'de'), null);
  }
  assert.equal(translationUrl('javascript:alert(1)', 'fr'), null);
});

test('every offered translation language works on the library host', () => {
  for (const [language] of LANGUAGES.filter(([code]) => code !== 'en')) {
    const target = new URL(translationUrl('https://library.fosco.edu.gh/catalogue', language));
    assert.equal(target.searchParams.get('tl'), language);
    assert.equal(target.searchParams.get('u'), 'https://library.fosco.edu.gh/catalogue');
  }
});
