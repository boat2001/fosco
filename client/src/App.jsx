import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, Outlet } from 'react-router-dom';

import { Header } from './components/Header.jsx';
import { Footer, BackToTop } from './components/Footer.jsx';

import { LIBRARY_URL } from './data/site.js';
import Home from './pages/Home.jsx';
import Portal from './pages/Portal.jsx';
import Notices from './pages/Notices.jsx';
import News from './pages/News.jsx';
import Article from './pages/Article.jsx';
import Events from './pages/Events.jsx';
import Gallery from './pages/Gallery.jsx';
import Alumni from './pages/Alumni.jsx';
import InternationalRelations from './pages/InternationalRelations.jsx';
import Contact from './pages/Contact.jsx';
import ContentPage from './pages/ContentPage.jsx';
import {
  AboutUs, MissionVision, Principal, GoverningCouncil, Management, Officers, AcademicStaff, NonAcademicStaff, Accreditation,
} from './pages/About.jsx';
import {
  Admission, Departments, Department, AcademicCalendar, Programmes, Programme, SupportedTeaching,
} from './pages/Academics.jsx';
import {
  Halls, HallDetail, StudentCouncil, Fees, Clubs, Counselling, ReportConcern,
} from './pages/Students.jsx';
import { Downloads, Policies, Handbook } from './pages/Resources.jsx';
import NotFound from './pages/NotFound.jsx';
import { DEPARTMENT_INFO } from './data/academics.js';

// The admin console is only needed by staff — keep it out of the public bundle.
const Admin = lazy(() => import('./pages/Admin.jsx'));
// The library is a site of its own (its own menu, footer and dashboard), loaded on demand.
const LibraryApp = lazy(() => import('./library/LibraryApp.jsx'));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    // A link to a section of another page (/academic-staff#science-department) lands on that section.
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps -- same-page hash links scroll natively
  return null;
}

/** Public site chrome: header and footer wrap every page except the admin console. */
function PublicLayout() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}

function LibraryRedirect() {
  useEffect(() => { window.location.replace(LIBRARY_URL); }, []);
  return <a href={LIBRARY_URL}>Visit the college library</a>;
}

export default function App() {
  const { pathname } = useLocation();
  if (/^https?:/.test(LIBRARY_URL) && /^\/library(?:-policy)?(?:\/|$)/i.test(pathname)) {
    return <LibraryRedirect />;
  }
  if (import.meta.env.MODE === 'public-site' &&
      /^\/(howfar|adboard|lekcha|admin|library\/admin)(\/|$)/i.test(pathname)) {
    return (
      <main className="container" style={{ paddingBlock: '5rem' }}>
        <h1>Online services are temporarily unavailable</h1>
        <p>You can still browse the college website.</p>
        <a href="/">Return to the homepage</a>
      </main>
    );
  }
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route
          path="/admin"
          element={
            <Suspense fallback={<div className="admin" />}>
              <Admin />
            </Suspense>
          }
        />

        {/* The library site, also served on its own at library.fosco.edu.gh. */}
        <Route
          path="/library/*"
          element={
            <Suspense fallback={<div className="lib-admin-loading" />}>
              <LibraryApp />
            </Suspense>
          }
        />

        {/* The portal is a standalone sign-in screen, outside the public chrome. */}
        <Route path="/portal" element={<Portal />} />

        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          {/* The portal replaced the old Today page; keep its bookmarks working. */}
          <Route path="today" element={<Navigate to="/portal" replace />} />
          <Route path="notices" element={<Notices />} />
          <Route path="news" element={<News />} />
          <Route path="news/:slug" element={<Article />} />
          <Route path="events" element={<Events />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="alumni" element={<Alumni />} />
          <Route path="international-relations" element={<InternationalRelations />} />
          <Route path="contact-us" element={<Contact />} />

          {/* About the College: purpose-built pages that share a section layout. */}
          <Route path="about-us" element={<AboutUs />} />
          <Route path="mission-vision" element={<MissionVision />} />
          <Route path="principal" element={<Principal />} />
          <Route path="governing-council" element={<GoverningCouncil />} />
          <Route path="management" element={<Management />} />
          <Route path="officers" element={<Officers />} />
          {/* Staff has no landing page of its own; send old links to the first directory. */}
          <Route path="staff" element={<Navigate to="/academic-staff" replace />} />
          <Route path="academic-staff" element={<AcademicStaff />} />
          <Route path="non-academic-staff" element={<NonAcademicStaff />} />
          {/* The staff directories were renamed from teaching / non-teaching; keep old links working. */}
          <Route path="teaching-staff" element={<Navigate to="/academic-staff" replace />} />
          <Route path="non-teaching-staff" element={<Navigate to="/non-academic-staff" replace />} />
          <Route path="accreditation" element={<Accreditation />} />

          {/* Academics */}
          {/* The archived policy page now lives inside the library site. */}
          <Route path="library-policy" element={<Navigate to="/library/policy" replace />} />
          <Route path="admission-to-foso-college-of-education" element={<Admission />} />
          <Route path="departments" element={<Departments />} />
          {Object.keys(DEPARTMENT_INFO).map((path) => (
            <Route key={path} path={path.slice(1)} element={<Department />} />
          ))}
          <Route path="arts-social-sciences-department" element={<Navigate to="/social-sciences-department" replace />} />
          <Route path="academic-calendar" element={<AcademicCalendar />} />
          <Route path="academic-programmes" element={<Programmes />} />
          <Route path="primary-education" element={<Programme />} />
          <Route path="jhs-education" element={<Programme />} />
          <Route path="supported-teaching-in-schools" element={<SupportedTeaching />} />

          {/* Students and resources */}
          <Route path="halls" element={<Halls />} />
          <Route path="halls/:hallSlug" element={<HallDetail />} />
          <Route path="campus-life" element={<Navigate to="/halls" replace />} />
          <Route path="src" element={<StudentCouncil />} />
          <Route path="fees-and-tuition" element={<Fees />} />
          <Route path="fees-schedule" element={<Navigate to="/fees-and-tuition" replace />} />
          <Route path="clubs-and-societies" element={<Clubs />} />
          <Route path="counselling" element={<Counselling />} />
          <Route path="gender-and-inclusion-policy" element={<ContentPage pageSlug="gender-and-inclusion-policy" />} />
          <Route path="faqs" element={<ContentPage pageSlug="faqs" />} />
          <Route path="report-a-concern" element={<ReportConcern />} />
          <Route path="downloads" element={<Downloads />} />
          <Route path="policies" element={<Policies />} />
          <Route path="student_handbook" element={<Handbook />} />

          {/* Every other archived WordPress page renders from its stored blocks. */}
          <Route path=":slug" element={<ContentPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
