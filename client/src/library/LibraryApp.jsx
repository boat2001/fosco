import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { BackToTop } from '../components/Footer.jsx';
import { LibFooter, LibHeader, SettingsProvider } from './Chrome.jsx';
import Home from './pages/Home.jsx';
import { BookDetail, Catalogue, NewArrivals } from './pages/Catalogue.jsx';
import Resources from './pages/Resources.jsx';
import { ResearchHelp, Services } from './pages/Services.jsx';
import ELibrary from './pages/ELibrary.jsx';
import Borrow from './pages/Borrow.jsx';
import { About, Faqs, LibNotFound, News, Policy, PostRedirect, Staff } from './pages/About.jsx';
import Ask from './pages/Ask.jsx';
import { PastQuestions, ProjectWorks } from './pages/Archives.jsx';
import { IS_LIBRARY_HOST, to } from './base.js';

/** Sends a renamed page's old address to its new one, keeping any filters in the query. */
function MovedTo({ path }) {
  const { search } = useLocation();
  return <Navigate to={to(path) + search} replace />;
}
import './library.css';

// Only librarians need the dashboard, so it loads on demand.
const LibraryAdmin = lazy(() => import('./admin/LibraryAdmin.jsx'));

function Layout() {
  return (
    <div className="lib-site">
      <a className="skip-link" href="#lib-main">Skip to content</a>
      <LibHeader />
      <main id="lib-main">
        <Outlet />
      </main>
      <LibFooter />
      <BackToTop />
    </div>
  );
}

/** On its own host the library has no parent app to reset scroll for it. */
function ScrollReset() {
  const { pathname } = useLocation();
  useEffect(() => { if (IS_LIBRARY_HOST) window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/**
 * The library site. Route paths are relative, so the same tree serves both
 * library.fosco.edu.gh/ and fosco.edu.gh/library/.
 */
export default function LibraryApp() {
  return (
    <SettingsProvider>
      <ScrollReset />
      <Routes>
        <Route
          path="admin/*"
          element={<Suspense fallback={<div className="lib-admin-loading" aria-busy="true" />}><LibraryAdmin /></Suspense>}
        />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="catalogue" element={<Catalogue />} />
          <Route path="catalogue/:id" element={<BookDetail />} />
          <Route path="new-arrivals" element={<NewArrivals />} />
          <Route path="past-questions" element={<PastQuestions />} />
          <Route path="project-works" element={<ProjectWorks />} />
          <Route path="online-resources" element={<Resources />} />
          <Route path="e-library" element={<ELibrary />} />
          {/* Renamed pages: keep old links and bookmarks working. */}
          <Route path="e-resources" element={<MovedTo path="/online-resources" />} />
          <Route path="resources" element={<MovedTo path="/online-resources" />} />
          <Route path="borrowing" element={<MovedTo path="/borrow" />} />
          <Route path="spaces" element={<MovedTo path="/e-library" />} />
          <Route path="services" element={<Services />} />
          <Route path="borrow" element={<Borrow />} />
          <Route path="research-help" element={<ResearchHelp />} />
          <Route path="about" element={<About />} />
          <Route path="staff" element={<Staff />} />
          <Route path="policy" element={<Policy />} />
          <Route path="faqs" element={<Faqs />} />
          <Route path="news" element={<News />} />
          <Route path="news/:slug" element={<PostRedirect />} />
          <Route path="ask" element={<Ask />} />
          <Route path="*" element={<LibNotFound />} />
        </Route>
      </Routes>
    </SettingsProvider>
  );
}
