/************************
| => App.jsx            |
| => Boatenberg         |
| => 14th Sept, 2025    |
*************************/
import { useEffect } from 'react';
import { useLocation, BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from "./lib/AuthContext";
import OfficerWorkspace from "./pages/officers/OfficerWorkspace";
import { officerRouteRoles } from "./pages/officers/officer-config";
import Layout from "./components/layout/Layout";
import Login from "./components/Login";
import Handoff from "./components/Handoff";
import ProtectedRoute from "./lib/ProtectedRoute";
import { ActionFeedbackProvider } from "./components/ui/ActionFeedbackProvider";

// App component styles
import "./App.css";

// pages
{/* it-office  */}
// import IT_Dashboard from "./pages/it-office/IT_Dashboard.jsx";
// import Systems from "./pages/it-office/Systems.jsx";
// import Projects from "./pages/it-office/Projects.jsx";

{/* principal */}
// import Principal_Dashboard from "./pages/principal/Principal_Dashboard.jsx";
// import PrincipalAcademics from "./pages/principal/Academics.jsx";
// import Management from "./pages/principal/Management.jsx";
// import PrincipalFinance from "./pages/principal/Finance.jsx";

{/* accounts-office */}
import Accounts_Dashboard from "./pages/accounts/Accounts_Dashboard.jsx";
import Payments from "./pages/accounts/Payments.jsx";
import Reconciliation from "./pages/accounts/Reconciliation.jsx";

{/* finance-office */}
// import Finance_Dashboard from "./pages/finance/Finance_Dashboard.jsx";
// import Billing from "./pages/finance/Billing.jsx";
// import Approvals from "./pages/finance/Approvals.jsx";

{/* registry */}
import Registry_Dashboard from "./pages/registry/Registry_Dashboard.jsx";
import Students from "./pages/registry/Students.jsx";
import Staff from "./pages/registry/Staff.jsx";

{/* vice principal */}
// import Vice_Dashboard from "./pages/vice/Vice_Dashboard.jsx";
// import Admissions from "./pages/vice/Admissions.jsx";
// import Committees from "./pages/vice/Committees.jsx";

{/* general */}
import Announcements from "./pages/general/Announcements.jsx";
import ReportedIssues from "./pages/general/Feedback.jsx";
import OfficeChat from "./pages/general/OfficeChat.jsx";
import Notifications from "./pages/general/Notifications.jsx";
import Settings from "./pages/general/Settings.jsx";

{/* src */}
// import SRC_Dashboard from "./components/pages/src/SRC_Dashboard.jsx";

{/* lecturer */}
// import Lecturer_Dashboard from './components/pages/lecturer/Lecturer_Dashboard.jsx';

{/* user account */}
import Account from "./components/Account.jsx";


function ScrollToTop() {
  const location = useLocation();
  
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    });
  }, [location.pathname]);
  
  return null;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <ActionFeedbackProvider defaultReportPath="/reported-issues">
          <ScrollToTop />
          <Routes>
            <Route index element={<Login />} />
            {/* Signed in on the college website: exchange the one-time code for a session. */}
            <Route path="/handoff" element={<Handoff />} />

            <Route path="/" element={<Layout />}>
              <Route element={<ProtectedRoute />}>
                {Object.entries(officerRouteRoles).map(([path, roles]) => (
                  <Route key={path} element={<ProtectedRoute requiredRoles={roles} />}>
                    <Route path={path} element={<OfficerWorkspace key={path} pageKey={path} />} />
                  </Route>
                ))}

                {/* it-office  */}
                {/* <Route path="it-dashboard" element={<IT_Dashboard />} />
                <Route path="systems" element={<Systems />} />
                <Route path="projects" element={<Projects />} /> */}
              
                {/* principal */}
                {/* <Route path="principal-dashboard" element={<Principal_Dashboard />} />
                <Route path="management" element={<Management />} />
                <Route path="finance" element={<PrincipalFinance />} />
                <Route path="academics" element={<PrincipalAcademics />} /> */}
                
                {/* accounts-office */}
                <Route path="accounts-dashboard" element={<Accounts_Dashboard />} />
                <Route path="payments" element={<Payments />} />
                <Route path="reconciliation" element={<Reconciliation />} />

                {/* finance-office */}
                {/* <Route path="finance-dashboard" element={<Finance_Dashboard />} />
                <Route path="billing" element={<Billing />} />
                <Route path="approvals" element={<Approvals />} /> */}

                {/* registry */}
                <Route path="registry-dashboard" element={<Registry_Dashboard />} />
                <Route path="students" element={<Students />} />
                <Route path="staff" element={<Staff />} />

                {/* academic */}

                {/* librarian */}

                {/* secretary */}

                {/* src */}
                {/* <Route path="src-dashboard" element={<SRC_Dashboard />} /> */}

                {/* vice principal */}
                {/* <Route path="vice-dashboard" element={<Vice_Dashboard />} />
                <Route path="admissions" element={<Admissions />} />
                <Route path="committees" element={<Committees />} /> */}

                {/* general modules */}
                <Route path="notifications" element={<Notifications />} />
                <Route path="announcements" element={<Announcements />} />
                <Route path="reported-issues" element={<ReportedIssues />} />
                <Route path="office-chat" element={<OfficeChat />} />
                <Route path="settings" element={<Settings />} />

                {/* user account */}
                <Route path="my-account" element={<Account />} />
              </Route>
            </Route>

          </Routes>
        </ActionFeedbackProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

