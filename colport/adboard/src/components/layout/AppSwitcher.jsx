import { useEffect, useRef, useState } from "react";
import { MdApps } from "react-icons/md";
import { useAuth } from "../../lib/auth-context";
import { APPS, WEBSITE, appsFor, openApp } from "../../../../shared/apps";
import "./AppSwitcher.css";

const CURRENT = "adboard";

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
        <MdApps />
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
