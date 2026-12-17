export const LANGUAGES = [
  ['en', 'English'], ['fr', 'Français'], ['es', 'Español'],
  ['pt', 'Português'], ['zh-CN', '中文（简体）'], ['de', 'Deutsch'], ['ru', 'Русский'],
];

export function canTranslatePage(value) {
  try {
    const page = new URL(value);
    return ['https:', 'http:'].includes(page.protocol) &&
      !/(?:^|\/)(?:admin|portal|today|howfar|adboard|lekcha|api|report-a-concern)(?:\/|$)/i.test(decodeURIComponent(page.pathname));
  } catch { return false; }
}

export function currentLanguage(cookie = document.cookie) {
  const value = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('googtrans='));
  const language = value?.slice('googtrans='.length).split('/').pop();
  return LANGUAGES.some(([code]) => code === language) ? language : 'en';
}

// Clear both host-only and inherited cookies so returning to English also works
// on a library subdomain. Never persist a language just because it was selected.
export function clearTranslationCookies(doc = document, hostname = window.location.hostname) {
  const domains = ['', ...hostname.split('.').map((_, i, parts) => parts.slice(i).join('.')).filter((host) => host.includes('.')).map((host) => `; domain=${host}`)];
  for (const domain of domains) doc.cookie = `googtrans=; path=/; max-age=0${domain}`;
}

// The select exists before Google's supported-language request completes.
export function readyTranslator(doc = document) {
  const selector = doc.querySelector('#fosco-google-translate .goog-te-combo');
  return selector && LANGUAGES.every(([code]) => code === 'en' ||
    Array.from(selector.options).some((option) => option.value === code)) ? selector : null;
}

let pending;
export function loadTranslator(win = window, doc = document) {
  if (readyTranslator(doc)) return Promise.resolve();
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    let timer;
    const finish = (error) => {
      win.clearTimeout(timer);
      delete win.foscoTranslateInit;
      if (error) {
        doc.getElementById('fosco-translate-script')?.remove();
        pending = undefined;
        reject(error);
      } else resolve();
    };
    timer = win.setTimeout(() => finish(new Error('Translation could not load. Please try again or use your browser’s Translate option.')), 15000);
    let mount = doc.getElementById('fosco-google-translate');
    if (!mount) {
      mount = doc.createElement('div');
      mount.id = 'fosco-google-translate';
      mount.hidden = true;
      mount.className = 'notranslate';
      doc.body.appendChild(mount);
    }
    win.foscoTranslateInit = () => {
      try {
        new win.google.translate.TranslateElement({
          pageLanguage: 'en', includedLanguages: LANGUAGES.filter(([code]) => code !== 'en').map(([code]) => code).join(','),
          autoDisplay: false,
        }, mount.id);
        // The callback means the library loaded; the selector is added later.
        win.clearTimeout(timer);
        let attempts = 0;
        const wait = () => {
          if (readyTranslator(doc)) finish();
          else if (++attempts >= 200) finish(new Error('Translation is unavailable. Please try again later.'));
          else timer = win.setTimeout(wait, 100);
        };
        wait();
      } catch (error) { finish(error); }
    };
    const script = doc.createElement('script');
    script.id = 'fosco-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=foscoTranslateInit';
    script.async = true;
    script.onerror = () => finish(new Error('Translation could not load. Check your connection or use your browser’s Translate option.'));
    doc.head.appendChild(script);
  });
  return pending;
}

// Google sets its cookie and translated-ltr class before the API returns.
// Its translated text wrappers distinguish completion from a failed API call.
export function waitForTranslation(language, win = window, doc = document) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      if (currentLanguage(doc.cookie) === language &&
          doc.querySelector('#root main font[style] font[style]')) {
        resolve();
      } else if (++attempts >= 150) {
        reject(new Error('The page could not be translated. Please try again or use your browser Translate option.'));
      } else win.setTimeout(check, 200);
    };
    check();
  });
}

export async function translatePage(language, win = window, doc = document) {
  if (!LANGUAGES.some(([code]) => code === language) || language === 'en') {
    throw new Error('Choose a supported translation language.');
  }
  await loadTranslator(win, doc);
  const selector = readyTranslator(doc);
  // Google restores its cookie itself. Dispatching the same selection again
  // can interrupt that request (and StrictMode can call restoration twice).
  if (selector.value !== language) {
    selector.value = language;
    selector.dispatchEvent(new win.Event('change', { bubbles: true }));
  }
  await waitForTranslation(language, win, doc);
}
