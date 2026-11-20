import { useEffect } from 'react';
import { useLocation, BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from "./lib/AuthContext";
import { DataProvider } from './lib/DataContext';
import ProtectedRoute from "./lib/ProtectedRoute";
import Layout from "./components/layout/Layout";
import { ActionFeedbackProvider } from "./components/ui/ActionFeedbackProvider";
import Account from "./pages/Account";
import Login from "./components/resources/Login";
import Handoff from "./components/resources/Handoff";

// pages
import Dashboard from "./pages/Dashboard";
import Fees from "./pages/Fees";
import FeesOverview from "./pages/Fees/FeesOverview";
import PayFees from "./pages/Fees/PayFees";
import Academics from "./pages/Academics";
import Announcements from "./pages/Announcements";
import MembersChat from "./pages/MembersChat";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import Help from "./pages/Help";
import ReportIssue from "./pages/ReportIssue";

// admission
import Admission_Layout from "./admission/Admission_Layout";

// App component styles
import "./App.css";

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
      <DataProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <ActionFeedbackProvider defaultReportPath="/help">
            <ScrollToTop />
            <Routes>
              <Route index element={<Login />} />
              <Route path="/login" element={<Login />} />
              {/* Signed in on the college website: exchange the one-time code for a session. */}
              <Route path="/handoff" element={<Handoff />} />
              <Route path="/admission" element={<Admission_Layout />} />

              {/* All protected app pages under Layout */}
              <Route path="/" element={<Layout />}>
                {/* optionally wrap groups in ProtectedRoute */}
                <Route element={<ProtectedRoute />}>
                  <Route path='/student-dashboard' element={<Dashboard />} />
                  <Route path='/fees' element={<Fees />} />
                  <Route path='/fees/overview' element={<FeesOverview />} />
                  <Route path='/fees/pay' element={<PayFees />} />
                  <Route path='/payments' element={<PayFees />} />
                  <Route path='/payments/history' element={<PayFees />} />
                  <Route path='/academics' element={<Academics />} />
                  <Route path='/announcements' element={<Announcements />} />
                  <Route path='/members-chat' element={<MembersChat />} />
                  <Route path='/members-chat/search' element={<MembersChat />} />
                  <Route path='/members-chat/chat/:chatId' element={<MembersChat />} />
                  <Route path='/notifications' element={<Notifications />} />
                  <Route path='/report-issue' element={<ReportIssue />} />
                  <Route path='/settings' element={<Settings />} />
                  <Route path='/help' element={<Help />} />
                  <Route path='/my-account' element={<Account />} />
                </Route>
              </Route>

              {/* catch-all: redirect to /login or to root */}
            </Routes>
          </ActionFeedbackProvider>
        </BrowserRouter>
      </DataProvider>
    </AuthProvider>
  );
}

export default App;
