import { useEffect, useState } from 'react';
import { Icon } from './Icons.jsx';

// The site's bold bands (home hero, page banners, footer, dark sections) come
// in two looks: dark navy (the default) or light. Only those bands change.
const KEY = 'fosco-theme';

export function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch { /* private mode */ }
  }, [theme]);

  // Keep other tabs, and the library's own top bar, in step.
  useEffect(() => {
    const sync = (event) => { if (event.key === KEY && event.newValue) setTheme(event.newValue === 'light' ? 'light' : 'dark'); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const dark = theme === 'dark';
  // One switch: the thumb slides between the sun (light) and the moon (dark).
  return (
    <button
      type="button"
      role="switch"
      className="theme-toggle"
      data-theme-state={theme}
      aria-checked={dark}
      aria-label="Dark theme"
      title={dark ? 'Switch to the light theme' : 'Switch to the dark theme'}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <span className="theme-toggle__track" aria-hidden="true">
        <Icon name="sun" size={13} className="theme-toggle__sun" />
        <Icon name="moon" size={13} className="theme-toggle__moon" />
        <span className="theme-toggle__thumb">
          <Icon name={dark ? 'moon' : 'sun'} size={13} />
        </span>
      </span>
      <span className="theme-toggle__label" aria-hidden="true">{dark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
