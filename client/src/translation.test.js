import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, canTranslatePage, currentLanguage, clearTranslationCookies, loadTranslator, readyTranslator, waitForTranslation, translatePage } from './translation.js';

test('public pages including local previews support in-page translation', () => {
  for (const url of ['https://fosco.edu.gh/news/welcome', 'https://library.fosco.edu.gh/catalogue', 'http://localhost:5173/']) assert.equal(canTranslatePage(url), true);
  for (const path of ['/admin', '/portal', '/today', '/library/admin/settings', '/howfar/app', '/adboard', '/lekcha', '/api/content', '/report-a-concern', '/%61dmin']) assert.equal(canTranslatePage(`https://fosco.edu.gh${path}`), false);
  for (const url of ['javascript:alert(1)', 'invalid']) assert.equal(canTranslatePage(url), false);
});

test('language reflects the active translation cookie, not a stale saved preference', () => {
  for (const [code] of LANGUAGES) assert.equal(currentLanguage(`session=x; googtrans=/en/${code}`), code);
  assert.equal(currentLanguage(''), 'en');
  assert.equal(currentLanguage('googtrans=/en/invalid'), 'en');
});

test('English clears host and inherited translation cookies', () => {
  const writes = [];
  clearTranslationCookies({ set cookie(value) { writes.push(value); } }, 'library.fosco.edu.gh');
  assert.ok(writes.includes('googtrans=; path=/; max-age=0'));
  assert.ok(writes.some((value) => value.endsWith('; domain=fosco.edu.gh')));
  assert.ok(writes.every((value) => value.includes('max-age=0')));
});

test('loader reports a blocked script, can retry, and initializes only once', async () => {
  const elements = new Map();
  const timers = new Map();
  let sequence = 0;
  const win = {
    setTimeout(fn) { timers.set(++sequence, fn); return sequence; },
    clearTimeout(id) { timers.delete(id); },
  };
  let ready = false;
  const doc = {
    querySelector() { return ready ? { options: LANGUAGES.map(([value]) => ({ value })) } : null; },
    getElementById(id) { return elements.get(id); },
    createElement() { return { querySelector() { return ready ? { options: LANGUAGES.map(([value]) => ({ value })) } : null; }, remove() { elements.delete(this.id); } }; },
    body: { appendChild(node) { elements.set(node.id, node); } },
    head: { appendChild(node) { elements.set(node.id, node); } },
  };
  const first = loadTranslator(win, doc);
  assert.equal(loadTranslator(win, doc), first);
  assert.match(elements.get('fosco-translate-script').src, /^https:\/\/translate.google.com\//);
  elements.get('fosco-translate-script').onerror();
  await assert.rejects(first, /could not load/);
  assert.equal(elements.has('fosco-translate-script'), false);
  const timedOut = loadTranslator(win, doc);
  [...timers.values()][0]();
  await assert.rejects(timedOut, /could not load/);
  let initialized = 0;
  win.google = { translate: { TranslateElement: function (options, id) {
    initialized++;
    assert.equal(options.pageLanguage, 'en');
    assert.equal(id, 'fosco-google-translate');
    ready = true;
  } } };
  const retry = loadTranslator(win, doc);
  win.foscoTranslateInit();
  await retry;
  await loadTranslator(win, doc);
  assert.equal(initialized, 1);
  assert.equal(timers.size, 0);
});

test('an empty or partly populated Google select is not ready', () => {
  const select = { options: [] };
  const doc = { querySelector: () => select };
  assert.equal(readyTranslator(doc), null);
  select.options = [{ value: 'fr' }];
  assert.equal(readyTranslator(doc), null);
  select.options = LANGUAGES.filter(([code]) => code !== 'en').map(([value]) => ({ value }));
  assert.equal(readyTranslator(doc), select);
});

test('a cookie alone never reports successful translation', async () => {
  const callbacks = [];
  const win = { setTimeout(fn) { callbacks.push(fn); } };
  const doc = { cookie: 'googtrans=/en/fr', querySelector: () => null, documentElement: { lang: 'en' } };
  const result = waitForTranslation('fr', win, doc);
  while (callbacks.length) callbacks.shift()();
  await assert.rejects(result, /could not be translated/);
  assert.equal(doc.documentElement.lang, 'en');
});

test('translation completes only after translated text appears', async () => {
  const callbacks = [];
  let translated = false;
  const win = { setTimeout(fn) { callbacks.push(fn); } };
  const doc = { cookie: 'googtrans=/en/fr', querySelector: () => translated ? {} : null, documentElement: { lang: 'en' } };
  const result = waitForTranslation('fr', win, doc);
  assert.equal(doc.documentElement.lang, 'en');
  translated = true;
  callbacks.shift()();
  await result;
  assert.equal(doc.documentElement.lang, 'en');
});

test('a restored language is not dispatched again, including concurrent restoration', async () => {
  let dispatched = 0;
  const selector = {
    value: 'fr', options: LANGUAGES.map(([value]) => ({ value })),
    dispatchEvent() { dispatched++; },
  };
  const doc = {
    cookie: 'googtrans=/en/fr',
    querySelector(query) { return query.startsWith('#root') ? {} : selector; },
  };
  const win = { Event: class {} };
  await translatePage('fr', win, doc);
  assert.equal(dispatched, 0);
  selector.value = '';
  await Promise.all([translatePage('fr', win, doc), translatePage('fr', win, doc)]);
  assert.equal(dispatched, 1);
});
