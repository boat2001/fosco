export const LANGUAGES = [
  ['en', 'English'],
  ['fr', 'Français'],
  ['es', 'Español'],
  ['pt', 'Português'],
  ['zh-CN', '中文（简体）'],
  ['de', 'Deutsch'],
  ['ru', 'Русский'],
];

// Only public pages belong in an external translation service. Do not forward
// query strings or fragments, which can contain form data or authentication tokens.
export function translationUrl(value, language) {
  if (language === 'en' || !LANGUAGES.some(([code]) => code === language)) return null;
  const page = new URL(value);
  if (!['https:', 'http:'].includes(page.protocol) ||
      /(?:^|\/)(?:admin|portal|howfar|adboard|lekcha|api)(?:\/|$)/i.test(page.pathname)) return null;
  page.search = '';
  page.hash = '';
  page.username = '';
  page.password = '';
  const target = new URL('https://translate.google.com/translate');
  target.search = new URLSearchParams({ sl: 'en', tl: language, u: page.href }).toString();
  return target.href;
}
