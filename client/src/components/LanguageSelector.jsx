import { useId, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LANGUAGES, translationUrl } from '../translation.js';
import '../styles/translation.css';

const STORAGE_KEY = 'fosco-translation-language';

export default function LanguageSelector() {
  const id = useId();
  const { pathname, search, hash } = useLocation();
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return LANGUAGES.some(([code]) => code === saved) ? saved : 'en';
    } catch { return 'en'; }
  });
  const [error, setError] = useState('');
  return (
    <div className="language-selector notranslate" translate="no">
      <select id={id} aria-label="Choose page language" value={language} aria-describedby={`${id}-help`} onChange={(event) => {
        const next = event.target.value;
        const page = window.location.origin + pathname + search + hash;
        const target = translationUrl(page, next);
        const local = /^(localhost|127\..*|\[::1\])$/.test(window.location.hostname);
        if (next !== 'en' && (local || !target)) {
          setError(local ? 'Translation is available on the public website, not this local preview.' : 'Translation is unavailable on this page.');
          return;
        }
        setError('');
        setLanguage(next);
        try { localStorage.setItem(STORAGE_KEY, next); } catch { /* Storage is optional. */ }
        // Navigate in this tab immediately: changing the selector must perform
        // translation rather than merely saving a preference for a separate link.
        window.location.assign(target || page);
      }}>
        {LANGUAGES.map(([code, label]) => <option key={code} value={code} lang={code}>{label}</option>)}
      </select>
      <span id={`${id}-help`} className="language-selector__help">Choosing a language opens this page in Google Translate in the same tab.</span>
      {error && <span className="language-selector__error" role="alert">{error}</span>}
    </div>
  );
}
