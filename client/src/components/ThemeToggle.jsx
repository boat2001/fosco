import { useEffect, useState } from 'react';
import { Icon } from './Icons.jsx';

// The site's bold bands (home hero, page banners, footer, dark sections) come
// in two looks: dark navy (the default) or light. Only those bands change.
const KEY = 'fosco-theme';
const THEMES = [
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
];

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

  return (
    <div className="theme-toggle" role="group" aria-label="Colour theme">
      {THEMES.map((t) => (
        <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)} aria-label={`${t.label} theme`} title={`${t.label} theme`}>
          <Icon name={t.icon} size={13} />
          <span>{t.label}</span>
        </button>
      ))}
    </div>
  );
}
