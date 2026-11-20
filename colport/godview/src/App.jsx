import { useState } from 'react';
import { Helmet } from 'react-helmet';
import { useAuthSession } from './hooks/useAuthSession';
import { useGodviewData } from './hooks/useGodviewData';
import { useGodviewInsights } from './hooks/useGodviewInsights';
import { deriveEventRoute } from './lib/eventUtils';
import AuthScreen from './components/AuthScreen';
import TopBar from './components/TopBar';
import KpiSection from './components/KpiSection';
import PaymentAndUsageSection from './components/PaymentAndUsageSection';
import ActivityAndEventsSection from './components/ActivityAndEventsSection';
import UserKpiSection from './components/UserKpiSection';
import WatchlistAndStatusSection from './components/WatchlistAndStatusSection';
import ModuleAndTrendSection from './components/ModuleAndTrendSection';
import HotspotsAndSourcesSection from './components/HotspotsAndSourcesSection';
import RoleAndFailureSection from './components/RoleAndFailureSection';
import RecentPaymentsSection from './components/RecentPaymentsSection';
import StaffRoleSection from './components/StaffRoleSection';
import EventDetailModal from './components/EventDetailModal';

export default function App() {
  const auth = useAuthSession();
  const dataApi = useGodviewData({ session: auth.session, user: auth.user, setUser: auth.setUser });
  const insights = useGodviewInsights({
    data: dataApi.data,
    eventsState: dataApi.eventsState,
    userKpiEvents: dataApi.userKpiEvents,
    staff: dataApi.staff
  });

  const [activeEvent, setActiveEvent] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleLogin = () => {
    auth.handleLogin({
      onSuccess: (collegeId) => {
        dataApi.setFilters((prev) => ({ ...prev, collegeId: collegeId || prev.collegeId }));
      }
    });
  };

  const handleExport = () => {
    setIsExporting(true);
    try {
      const payload = JSON.stringify(
        {
          filters: dataApi.filters,
          data: dataApi.data,
          feesTrend: dataApi.feesTrend,
          categoryAnalysis: dataApi.categoryAnalysis,
          events: dataApi.eventsState,
          userKpiEvents: dataApi.userKpiEvents,
          actionHotspots: insights.actionHotspots,
          eventSourceBreakdown: insights.eventSourceBreakdown,
          eventStatusBreakdown: insights.eventStatusBreakdown,
          roleActivity: insights.roleActivity,
          failureRadar: insights.failureRadar,
          staffMix: insights.staffMix,
          developerWatchlist: insights.developerWatchlist
        },
        null,
        2
      );
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `godview-${dataApi.filters.collegeId || 'all'}-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const handleNavigateToModule = () => {
    if (!activeEvent) return;
    const url = deriveEventRoute(activeEvent);
    if (url) {
      window.open(url, '_blank');
    }
  };

  if (!auth.session?.accessToken) {
    return (
      <AuthScreen
        loginForm={auth.loginForm}
        setLoginForm={auth.setLoginForm}
        authError={auth.authError}
        authLoading={auth.authLoading}
        onLogin={handleLogin}
      />
    );
  }

  const currentCollegeName =
    dataApi.collegeOptions.find((item) => item.id === dataApi.filters.collegeId)?.name ||
    dataApi.filters.collegeId ||
    'College';

  return (
    <div className="app">
      <Helmet>
        <title>Godview | Colport Analytics</title>
      </Helmet>

      <TopBar
        currentCollegeName={currentCollegeName}
        collegeOptions={dataApi.collegeOptions}
        filters={dataApi.filters}
        rangeOptions={auth.rangeOptions}
        onFilterChange={dataApi.handleFilterChange}
        loadingOverview={dataApi.loadingOverview}
        onRefresh={dataApi.handleRefresh}
        isExporting={isExporting}
        onExport={handleExport}
        onLogout={auth.handleLogout}
      />

      {dataApi.loadingOverview && <div className="loading-toast">Refreshing analytics data...</div>}
      {dataApi.error ? <div className="alert">{dataApi.error}</div> : null}
      {dataApi.eventsState.error ? <div className="alert">{dataApi.eventsState.error}</div> : null}

      <KpiSection
        kpis={dataApi.data.kpis}
        adoptionScore={insights.adoptionScore}
        activeModuleCount={insights.activeModuleCount}
        totalTrackedEvents={insights.totalTrackedEvents}
        mostUsedModule={insights.mostUsedModule}
        leastUsedModule={insights.leastUsedModule}
      />

      <PaymentAndUsageSection
        range={dataApi.data.range}
        paymentSplit={insights.paymentSplit}
        productUsage={insights.productUsage}
        decisionInsights={insights.decisionInsights}
      />

      <ActivityAndEventsSection
        activity={dataApi.data.activity}
        eventFilters={dataApi.eventFilters}
        onEventFilterChange={dataApi.handleEventFilterChange}
        eventModuleOptions={insights.eventModuleOptions}
        eventUserTypeOptions={insights.eventUserTypeOptions}
        eventsState={dataApi.eventsState}
        onEventClick={setActiveEvent}
      />

      <UserKpiSection userKpis={insights.userKpis} />

      <WatchlistAndStatusSection
        developerWatchlist={insights.developerWatchlist}
        eventStatusBreakdown={insights.eventStatusBreakdown}
      />

      <ModuleAndTrendSection
        moduleSummaries={insights.moduleSummaries}
        totalTrackedEvents={insights.totalTrackedEvents}
        feesTrend={dataApi.feesTrend}
        categoryAnalysis={dataApi.categoryAnalysis}
      />

      <HotspotsAndSourcesSection
        actionHotspots={insights.actionHotspots}
        eventSourceBreakdown={insights.eventSourceBreakdown}
      />

      <RoleAndFailureSection roleActivity={insights.roleActivity} failureRadar={insights.failureRadar} />

      <RecentPaymentsSection payments={dataApi.data.payments} />

      <StaffRoleSection
        staff={dataApi.staff}
        staffLoading={dataApi.staffLoading}
        staffError={dataApi.staffError}
        onStaffTypeChange={dataApi.handleStaffTypeChange}
        staffMix={insights.staffMix}
      />

      <EventDetailModal
        event={activeEvent}
        onClose={() => setActiveEvent(null)}
        onNavigate={handleNavigateToModule}
      />
    </div>
  );
}
