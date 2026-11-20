import { useCallback, useEffect, useRef, useState } from 'react';
import { api, safeRequest, setStoredUser } from '../lib/api';
import { defaultCollegeOptions, rangeOptions, initialData } from '../lib/constants';
import { chartRangeFromSelection } from '../lib/format';

export function useGodviewData({ session, user, setUser }) {
  const [data, setData] = useState(initialData);
  const [feesTrend, setFeesTrend] = useState([]);
  const [categoryAnalysis, setCategoryAnalysis] = useState([]);
  const [eventsState, setEventsState] = useState({
    total: 0,
    items: [],
    loading: false,
    error: ''
  });
  const [userKpiEvents, setUserKpiEvents] = useState([]);
  const [error, setError] = useState('');
  const [collegeOptions, setCollegeOptions] = useState(defaultCollegeOptions);
  const [filters, setFilters] = useState({
    collegeId: defaultCollegeOptions[0]?.id || '',
    range: rangeOptions[2] || ''
  });
  const [eventFilters, setEventFilters] = useState({
    module: 'all',
    status: 'all',
    userType: 'all'
  });
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [staff, setStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState('');
  const lastViewEventKeyRef = useRef('');

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleEventFilterChange = (key, value) => {
    setEventFilters((prev) => ({ ...prev, [key]: value }));
  };

  const loadOverview = useCallback(async () => {
    if (!session?.accessToken) return;
    setError('');
    setLoadingOverview(true);
    const [overviewRes, trendRes, categoryRes] = await Promise.all([
      safeRequest(() =>
        api.get('/analytics/overview', { collegeId: filters.collegeId, range: filters.range })
      ),
      safeRequest(() =>
        api.get('/charts/fees-trend', {
          collegeId: filters.collegeId,
          range: chartRangeFromSelection(filters.range)
        })
      ),
      safeRequest(() =>
        api.get('/charts/category-analysis', { collegeId: filters.collegeId })
      )
    ]);

    if (overviewRes.data) {
      setData((prev) => ({
        ...prev,
        ...overviewRes.data,
        collegeId: filters.collegeId || overviewRes.data.college || prev.collegeId,
        range: filters.range || overviewRes.data.range || prev.range
      }));
    }

    if (trendRes.data) {
      setFeesTrend(Array.isArray(trendRes.data) ? trendRes.data : []);
    }

    if (categoryRes.data) {
      setCategoryAnalysis(Array.isArray(categoryRes.data) ? categoryRes.data : []);
    }

    const loadError = overviewRes.error || trendRes.error || categoryRes.error;
    if (loadError) setError(loadError);

    setLoadingOverview(false);
  }, [filters, session?.accessToken]);

  const loadStaff = useCallback(async () => {
    if (!session?.accessToken) return;
    setStaffError('');
    setStaffLoading(true);
    const { data: staffData, error: loadError } = await safeRequest(() => api.get('/staff'));
    if (staffData) {
      const list = Array.isArray(staffData) ? staffData : staffData.items || staffData.data || [];
      setStaff(list);
    } else if (loadError) {
      setStaffError(loadError);
      setStaff([]);
    }
    setStaffLoading(false);
  }, [session?.accessToken]);

  const loadEvents = useCallback(async () => {
    if (!session?.accessToken) return;

    setEventsState((prev) => ({ ...prev, loading: true, error: '' }));
    const params = {
      collegeId: filters.collegeId,
      range: filters.range,
      limit: 1500
    };

    if (eventFilters.module !== 'all') params.module = eventFilters.module;
    if (eventFilters.status !== 'all') params.status = eventFilters.status;
    if (eventFilters.userType !== 'all') params.userType = eventFilters.userType;

    const { data: response, error: loadError } = await safeRequest(() =>
      api.get('/analytics/events', params)
    );

    if (response) {
      setEventsState({
        total: Number(response.total) || 0,
        items: Array.isArray(response.items) ? response.items : [],
        loading: false,
        error: ''
      });
      return;
    }

    setEventsState((prev) => ({
      ...prev,
      loading: false,
      error: loadError || 'Failed to load events'
    }));
  }, [eventFilters, filters.collegeId, filters.range, session?.accessToken]);

  const loadUserKpiEvents = useCallback(async () => {
    if (!session?.accessToken) return;

    const { data: response } = await safeRequest(() =>
      api.get('/analytics/events', {
        collegeId: filters.collegeId,
        range: 'Last 90 days',
        limit: 2000
      })
    );

    if (response?.items && Array.isArray(response.items)) {
      setUserKpiEvents(response.items);
    }
  }, [filters.collegeId, session?.accessToken]);

  const handleStaffTypeChange = async (staffId, staffType) => {
    const previous = staff.find((item) => item.id === staffId);
    setStaff((prev) =>
      prev.map((item) =>
        item.id === staffId ? { ...item, staffType, isLecturer: staffType !== 'administrator' } : item
      )
    );
    const { error: updateError } = await safeRequest(() => api.patch(`/staff/${staffId}`, { staffType }));
    if (updateError) {
      setStaffError(updateError);
      if (previous) {
        setStaff((prev) => prev.map((item) => (item.id === staffId ? previous : item)));
      }
    }
  };

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    loadUserKpiEvents();
  }, [loadUserKpiEvents]);

  useEffect(() => {
    if (!session?.accessToken) return;
    safeRequest(() => api.get('/colleges')).then(({ data, error: loadError }) => {
      if (loadError) return;
      const list = Array.isArray(data) ? data : data?.items || data?.data || [];
      const mapped = list
        .map((college) => ({
          id: college.code || college.id,
          name: college.name || college.shortName || college.code
        }))
        .filter((college) => Boolean(college.id));
      if (mapped.length > 0) {
        setCollegeOptions(mapped);
        setFilters((prev) => ({
          ...prev,
          collegeId: mapped.some((item) => item.id === prev.collegeId) ? prev.collegeId : mapped[0].id
        }));
      }
    });
  }, [session?.accessToken]);

  useEffect(() => {
    if (!session?.accessToken || !filters.collegeId) return;
    setUser((prev) => {
      if (!prev) return prev;
      if (prev.collegeId === filters.collegeId) return prev;
      const nextUser = { ...prev, collegeId: filters.collegeId };
      setStoredUser(nextUser);
      return nextUser;
    });
  }, [filters.collegeId, session?.accessToken, setUser]);

  const handleRefresh = () => {
    loadOverview();
    loadStaff();
    loadEvents();
    loadUserKpiEvents();
  };

  useEffect(() => {
    if (!session?.accessToken) return;
    const interval = setInterval(() => {
      loadOverview();
      loadStaff();
      loadEvents();
      loadUserKpiEvents();
    }, 60000);
    return () => clearInterval(interval);
  }, [session?.accessToken, loadOverview, loadStaff, loadEvents, loadUserKpiEvents]);

  useEffect(() => {
    if (!session?.accessToken || !user?.id || !filters.collegeId) return;
    const key = `${user.id}:${filters.collegeId}`;
    if (lastViewEventKeyRef.current === key) return;
    lastViewEventKeyRef.current = key;
    safeRequest(() =>
      api.post('/analytics/events', {
        module: 'godview',
        action: 'dashboard_viewed',
        entity: 'godview',
        status: 'success'
      })
    );
  }, [filters.collegeId, session?.accessToken, user?.id]);

  return {
    data,
    feesTrend,
    categoryAnalysis,
    eventsState,
    userKpiEvents,
    error,
    collegeOptions,
    filters,
    eventFilters,
    loadingOverview,
    staff,
    staffLoading,
    staffError,
    handleFilterChange,
    handleEventFilterChange,
    handleStaffTypeChange,
    handleRefresh,
    setFilters
  };
}
