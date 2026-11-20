import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/auth";
import { APPS, WEBSITE, appsFor, openApp } from "../../../shared/apps";
import "./AppSwitcher.css";

const CURRENT = "lekcha";

const AppsIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">
    <path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z" />
  </svg>
);

/** Opens the other Colport apps this person can use, already signed in. */
export default function AppSwitcher() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("click", close, true);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close, true);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="app-switcher" ref={ref}>
      <button
        type="button"
        className="app-switcher__toggle"
        aria-label="Switch app"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <AppsIcon />
      </button>
      {open && (
        <div className="app-switcher__menu" role="menu">
          <p className="app-switcher__title">Your apps</p>
          {appsFor(user).map((id) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              className={`app-switcher__item${id === CURRENT ? " is-current" : ""}`}
              aria-current={id === CURRENT || undefined}
              onClick={() => (id === CURRENT ? setOpen(false) : openApp(CURRENT, id))}
            >
              <strong>{APPS[id].name}</strong>
              <span>{APPS[id].about}</span>
            </button>
          ))}
          <a role="menuitem" className="app-switcher__item" href={WEBSITE.path}>
            <strong>{WEBSITE.name}</strong>
            <span>{WEBSITE.about}</span>
          </a>
        </div>
      )}
    </div>
  );
}
