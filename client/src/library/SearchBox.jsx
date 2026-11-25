import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons.jsx';
import { to } from './base.js';
import { SEARCH_TARGETS } from './content.js';

/** Our own collections: the header search switches between these. */
export const LOCAL_TARGETS = SEARCH_TARGETS.filter((t) => !t.url);

/**
 * One search box, several destinations. Our collections open their own page
 * with ?q=; an outside service (Google Scholar) opens in a new tab.
 * `tone` is 'dark' on the hero and 'light' in the header panel.
 */
export function SearchBox({ targets = SEARCH_TARGETS, tone = 'dark', autoFocus = false, onDone, id = 'lib-search' }) {
  const [target, setTarget] = useState(targets[0].id);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const current = targets.find((t) => t.id === target);

  const submit = (e) => {
    e.preventDefault();
    const query = q.trim();
    if (current.url) {
      if (query) window.open(current.url + encodeURIComponent(query), '_blank', 'noopener');
      return;
    }
    navigate(to('/' + current.id) + (query ? `?q=${encodeURIComponent(query)}` : ''));
    onDone?.();
  };

  return (
    <form className={`lib-discover lib-discover--${tone}`} onSubmit={submit} role="search" aria-label="Search the library">
      {targets.length > 1 && <div className="lib-discover__tabs" role="radiogroup" aria-label="What to search">
        {targets.map((t) => (
          <label key={t.id} className={t.id === target ? 'is-active' : ''}>
            <input type="radio" name={`${id}-target`} value={t.id} checked={t.id === target} onChange={() => setTarget(t.id)} />
            {t.label}
            {t.url && <Icon name="external" size={11} />}
          </label>
        ))}
      </div>}
      <div className="lib-discover__row">
        <Icon name="search" size={20} className="lib-discover__icon" />
        <label htmlFor={`${id}-q`} className="sr-only">{current.placeholder}</label>
        <input
          id={`${id}-q`}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={current.placeholder}
          autoComplete="off"
          autoFocus={autoFocus}
        />
        <button type="submit" className="btn btn--primary">
          Search{current.url && <span className="sr-only"> {current.label} (opens in a new tab)</span>}
        </button>
      </div>
    </form>
  );
}
