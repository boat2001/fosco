import { useEffect, useId, useState } from 'react';
import { LANGUAGES, canTranslatePage, clearTranslationCookies, currentLanguage, translatePage } from '../translation.js';
import '../styles/translation.css';

export default function LanguageSelector() {
  const id = useId();
  const [language, setLanguage] = useState(currentLanguage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const allowed = canTranslatePage(window.location.href);

  useEffect(() => {
    // Google owns its widget outside React's root. A translated page gets a
    // fresh render on navigation, rather than reconciling translated text nodes.
    const navigate = (event) => {
      if (currentLanguage() === 'en' || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target.closest?.('a[href]');
      if (!anchor || anchor.download || (anchor.target && anchor.target !== '_self')) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      event.preventDefault();
      event.stopPropagation();
      if (!canTranslatePage(url.href)) clearTranslationCookies();
      window.location.assign(url.href);
    };
    document.addEventListener('click', navigate, true);
    if (!allowed) {
      if (currentLanguage() !== 'en') {
        clearTranslationCookies();
        window.location.reload();
      }
    } else if (currentLanguage() !== 'en') {
      let active = true;
      setBusy(true);
      translatePage(currentLanguage()).catch((err) => {
        clearTranslationCookies();
        if (active) {
          setLanguage('en');
          setError(err.message);
        }
      }).finally(() => { if (active) setBusy(false); });
      return () => {
        active = false;
        document.removeEventListener('click', navigate, true);
      };
    }
    return () => document.removeEventListener('click', navigate, true);
  }, [allowed]);

  const changeLanguage = async (event) => {
    const next = event.target.value;
    setError('');
    if (next === 'en') {
      clearTranslationCookies();
      window.location.reload();
      return;
    }
    // Reload when switching languages or retrying a failed Google session.
    if (currentLanguage() !== 'en' || error) {
      clearTranslationCookies();
      document.cookie = `googtrans=/en/${next}; path=/; SameSite=Lax`;
      window.location.reload();
      return;
    }
    setBusy(true);
    try {
      await translatePage(next);
      setLanguage(next);
    } catch (err) {
      clearTranslationCookies();
      setError(err.message);
    } finally { setBusy(false); }
  };

  if (!allowed) return null;
  return (
    <div className="language-selector notranslate" translate="no" aria-busy={busy}>
      <select id={id} aria-label="Choose page language" value={language} disabled={busy} aria-describedby={`${id}-help`} onChange={changeLanguage}>
        {LANGUAGES.map(([code, label]) => <option key={code} value={code} lang={code}>{label}</option>)}
      </select>
      <span id={`${id}-help`} className="language-selector__help" role="status">{busy ? 'Loading translation…' : 'Translate this page with Google Translate. Translations are automatic.'}</span>
      {busy && <span className="language-selector__status" aria-hidden="true" />}
      {error && <span className="language-selector__error" role="alert">{error}</span>}
    </div>
  );
}
