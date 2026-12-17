import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { IS_LIBRARY_HOST } from './library/base.js';

// The library moved from library.fosco.edu.gh to /library on the main site.
// If the old host reaches this build, send the visitor to the same page there.
if (IS_LIBRARY_HOST) {
  const { origin, pathname, search, hash } = window.location;
  window.location.replace(`${origin.replace('//library.', '//')}/library${pathname === '/' ? '' : pathname}${search}${hash}`);
}

import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/chrome.css';
import './styles/pages.css';
import './styles/decor.css';
import './styles/notices.css';
import './styles/portal.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      {IS_LIBRARY_HOST ? null : <App />}
    </BrowserRouter>
  </React.StrictMode>
);

import './styles/refinements.css';
import './styles/about.css';
import './styles/sections.css';
import './styles/international.css';
import './styles/alumni.css';
import './styles/life.css';
import './styles/newsroom.css';
import './styles/story.css';
import './styles/light-sections.css'; // keep last: the light theme for the navy bands (ThemeToggle.jsx)
