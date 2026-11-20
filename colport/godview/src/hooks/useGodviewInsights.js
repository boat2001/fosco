import { useMemo } from 'react';
import { trackedModules } from '../lib/constants';
import { normalizeText, toTitle, percent, parseMetricNumber, isWithinDays } from '../lib/format';
import { getEventUserKey, inferProduct } from '../lib/eventUtils';

export function useGodviewInsights({ data, eventsState, userKpiEvents, staff }) {
  const paymentSplit = useMemo(() => {
    const palette = ['var(--accent)', 'var(--warning)', 'var(--danger)', 'var(--core-chart)'];
    const raw = data.paymentSplit && data.paymentSplit.length
      ? data.paymentSplit
      : [
          { label: 'Successful', value: 0 },
          { label: 'Failed', value: 0 },
          { label: 'Pending', value: 0 }
        ];
    return raw.map((item, index) => ({
      label: item.label || `Slice ${index + 1}`,
      value: Number.isFinite(item.value) ? item.value : 0,
      color:
        item.color ||
        (normalizeText(item.status || item.label).includes('success')
          ? 'var(--accent)'
          : normalizeText(item.status || item.label).includes('fail')
            ? 'var(--danger)'
            : normalizeText(item.status || item.label).includes('pend')
              ? 'var(--warning)'
              : palette[index % palette.length])
    }));
  }, [data.paymentSplit]);

  const moduleSummaries = useMemo(() => {
    const counts = new Map();

    eventsState.items.forEach((event) => {
      const key = normalizeText(event.module || event.action || 'core');
      const current = counts.get(key) || {
        key,
        label: toTitle(key || 'core'),
        count: 0,
        product: inferProduct(event.module || event.action || event.detail)
      };
      current.count += 1;
      counts.set(key, current);
    });

    trackedModules.forEach((item) => {
      if (!counts.has(item.key)) {
        counts.set(item.key, {
          key: item.key,
          label: item.label,
          count: 0,
          product: item.product,
          expected: true
        });
      }
    });

    return Array.from(counts.values())
      .map((item) => ({
        ...item,
        expected: Boolean(item.expected || trackedModules.some((entry) => entry.key === item.key))
      }))
      .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.label.localeCompare(b.label)));
  }, [eventsState.items]);

  const productUsage = useMemo(() => {
    const grouped = { howfar: 0, adboard: 0, core: 0, godview: 0 };
    moduleSummaries.forEach((item) => {
      const key = item.product || 'core';
      grouped[key] = (grouped[key] || 0) + item.count;
    });
    const total = Object.values(grouped).reduce((sum, value) => sum + value, 0) || 1;
    return Object.entries(grouped).map(([key, count]) => ({
      key,
      label: toTitle(key),
      count,
      share: percent(count, total)
    }));
  }, [moduleSummaries]);

  const eventModuleOptions = useMemo(() => {
    const modules = Array.from(
      new Set(eventsState.items.map((item) => normalizeText(item.module)).filter(Boolean))
    )
      .slice(0, 20)
      .map((value) => ({ value, label: toTitle(value) }));
    return [{ value: 'all', label: 'All modules' }, ...modules];
  }, [eventsState.items]);

  const eventUserTypeOptions = useMemo(() => {
    const users = Array.from(
      new Set(eventsState.items.map((item) => normalizeText(item.userType)).filter(Boolean))
    ).sort();
    return [{ value: 'all', label: 'All user types' }, ...users.map((value) => ({ value, label: toTitle(value) }))];
  }, [eventsState.items]);

  const userKpis = useMemo(() => {
    const windows = [
      { id: 'daily', label: 'Daily', days: 1 },
      { id: 'weekly', label: 'Weekly', days: 7 },
      { id: 'monthly', label: 'Monthly', days: 30 }
    ];

    return windows.map((window) => {
      const scoped = userKpiEvents.filter((event) => isWithinDays(event.createdAt || event.time, window.days));
      const uniqueUsers = new Set(scoped.map((event) => getEventUserKey(event)).filter(Boolean));
      const sessions = scoped.length;
      const engagement = percent(uniqueUsers.size, Math.max(1, sessions));

      return {
        id: window.id,
        label: window.label,
        users: uniqueUsers.size,
        sessions,
        engagement
      };
    });
  }, [userKpiEvents]);

  const activeModuleCount = useMemo(
    () => moduleSummaries.filter((item) => item.expected && item.count > 0).length,
    [moduleSummaries]
  );

  const underusedModules = useMemo(
    () =>
      moduleSummaries
        .filter((item) => item.expected && item.count <= 1)
        .slice(0, 3)
        .map((item) => item.label),
    [moduleSummaries]
  );

  const mostUsedModule = moduleSummaries.find((item) => item.count > 0);
  const leastUsedModule = moduleSummaries
    .filter((item) => item.expected)
    .slice()
    .sort((a, b) => a.count - b.count)[0];
  const avgTicketDays = parseMetricNumber(
    data.kpis.find((item) => normalizeText(item.label).includes('ticket'))?.value || '0'
  );

  const adoptionScore = useMemo(() => {
    const howfarShare = productUsage.find((item) => item.key === 'howfar')?.share || 0;
    const adboardShare = productUsage.find((item) => item.key === 'adboard')?.share || 0;
    const balance = 100 - Math.abs(howfarShare - adboardShare);
    const moduleCoverage = percent(activeModuleCount, trackedModules.length);
    const successRate = paymentSplit.find((item) => normalizeText(item.label).includes('success'))?.value || 0;
    return Math.max(0, Math.min(100, Math.round(moduleCoverage * 0.4 + balance * 0.25 + successRate * 0.35)));
  }, [activeModuleCount, paymentSplit, productUsage]);

  const decisionInsights = useMemo(() => {
    const failedRate = paymentSplit.find((item) => normalizeText(item.label).includes('fail'))?.value || 0;
    const pendingRate = paymentSplit.find((item) => normalizeText(item.label).includes('pending'))?.value || 0;
    const insights = [];
    if (underusedModules.length > 0) {
      insights.push(`Underused modules: ${underusedModules.join(', ')}`);
    }
    if (failedRate > 10 || pendingRate > 20) {
      insights.push(`Payment risk is elevated: failed ${failedRate}% and pending ${pendingRate}%.`);
    }
    if (avgTicketDays > 2.5) {
      insights.push(`Support response is slow at ${avgTicketDays.toFixed(1)} days average.`);
    }
    if (adoptionScore >= 75) {
      insights.push(`Adoption score is ${adoptionScore}/100 and platform usage is healthy.`);
    }
    if (insights.length === 0) {
      insights.push('Usage is balanced. Continue monitoring module depth and payment completion.');
    }
    return insights;
  }, [adoptionScore, avgTicketDays, paymentSplit, underusedModules]);

  const totalTrackedEvents = eventsState.total || eventsState.items.length || 0;

  const eventStatusBreakdown = useMemo(() => {
    const counts = new Map();
    eventsState.items.forEach((event) => {
      const key = normalizeText(event.status) || 'unknown';
      const current = counts.get(key) || { key, label: toTitle(key), count: 0 };
      current.count += 1;
      counts.set(key, current);
    });
    return Array.from(counts.values())
      .sort((left, right) => (right.count !== left.count ? right.count - left.count : left.label.localeCompare(right.label)))
      .map((item) => ({
        ...item,
        share: percent(item.count, totalTrackedEvents || 1)
      }));
  }, [eventsState.items, totalTrackedEvents]);

  const eventSourceBreakdown = useMemo(() => {
    const counts = new Map();
    eventsState.items.forEach((event) => {
      const key = normalizeText(event.source) || 'unknown';
      const current = counts.get(key) || { key, label: key === 'unknown' ? 'Unknown source' : key, count: 0 };
      current.count += 1;
      counts.set(key, current);
    });
    return Array.from(counts.values())
      .sort((left, right) => (right.count !== left.count ? right.count - left.count : left.label.localeCompare(right.label)))
      .slice(0, 8)
      .map((item) => ({
        ...item,
        share: percent(item.count, totalTrackedEvents || 1)
      }));
  }, [eventsState.items, totalTrackedEvents]);

  const actionHotspots = useMemo(() => {
    const counts = new Map();
    eventsState.items.forEach((event) => {
      const key = normalizeText(event.action) || 'unknown';
      const current = counts.get(key) || {
        key,
        label: toTitle(key),
        count: 0,
        module: toTitle(event.module || 'core')
      };
      current.count += 1;
      counts.set(key, current);
    });
    return Array.from(counts.values())
      .sort((left, right) => (right.count !== left.count ? right.count - left.count : left.label.localeCompare(right.label)))
      .slice(0, 8)
      .map((item) => ({
        ...item,
        share: percent(item.count, totalTrackedEvents || 1)
      }));
  }, [eventsState.items, totalTrackedEvents]);

  const roleActivity = useMemo(() => {
    const counts = new Map();
    eventsState.items.forEach((event) => {
      const key = normalizeText(event.userRole || event.userType) || 'unknown';
      const current = counts.get(key) || { key, label: toTitle(key), count: 0 };
      current.count += 1;
      counts.set(key, current);
    });
    return Array.from(counts.values())
      .sort((left, right) => (right.count !== left.count ? right.count - left.count : left.label.localeCompare(right.label)))
      .slice(0, 8)
      .map((item) => ({
        ...item,
        share: percent(item.count, totalTrackedEvents || 1)
      }));
  }, [eventsState.items, totalTrackedEvents]);

  const failureRadar = useMemo(
    () =>
      eventsState.items
        .filter((event) => {
          const signal = normalizeText(event.status || event.detail || event.action);
          return (
            signal.includes('fail') ||
            signal.includes('error') ||
            signal.includes('reject') ||
            signal.includes('denied') ||
            signal.includes('expired') ||
            signal.includes('cancel')
          );
        })
        .slice(0, 10),
    [eventsState.items]
  );

  const staffMix = useMemo(() => {
    const counts = {
      administrator: 0,
      lecturer: 0,
      dual: 0,
      inactive: 0
    };

    staff.forEach((member) => {
      const normalizedStatus = normalizeText(member.status || 'active');
      if (normalizedStatus && normalizedStatus !== 'active') {
        counts.inactive += 1;
      }

      const staffType = normalizeText(member.staffType);
      if (staffType === 'dual') {
        counts.dual += 1;
        return;
      }
      if (staffType === 'lecturer' || member.isLecturer) {
        counts.lecturer += 1;
        return;
      }
      counts.administrator += 1;
    });

    return [
      { key: 'administrator', label: 'Administrators', count: counts.administrator },
      { key: 'lecturer', label: 'Lecturers', count: counts.lecturer },
      { key: 'dual', label: 'Dual-role staff', count: counts.dual },
      { key: 'inactive', label: 'Inactive staff', count: counts.inactive }
    ].map((item) => ({
      ...item,
      share: percent(item.count, staff.length || 1)
    }));
  }, [staff]);

  const developerWatchlist = useMemo(() => {
    const failedEvents = failureRadar.length;
    const sourceCount = eventSourceBreakdown.length;
    const authEvents = actionHotspots
      .filter((item) => normalizeText(item.key).includes('login') || normalizeText(item.key).includes('otp'))
      .reduce((sum, item) => sum + item.count, 0);
    const ticketLoad = moduleSummaries.find((item) => item.key === 'tickets')?.count || 0;

    return [
      {
        label: 'Failure pressure',
        value: failedEvents,
        note: failedEvents > 0 ? 'Investigate rejected, denied, and failed flows first.' : 'No acute failure signal in the current window.'
      },
      {
        label: 'Telemetry sources',
        value: sourceCount,
        note: 'Confirms how many clients or channels are sending analytics events.'
      },
      {
        label: 'Auth activity',
        value: authEvents,
        note: 'High auth churn can signal login friction or session expiry pressure.'
      },
      {
        label: 'Support load',
        value: ticketLoad,
        note: avgTicketDays > 2 ? `Average resolution is ${avgTicketDays.toFixed(1)} days.` : 'Ticket handling latency is under control.'
      }
    ];
  }, [actionHotspots, avgTicketDays, eventSourceBreakdown.length, failureRadar.length, moduleSummaries]);

  return {
    paymentSplit,
    moduleSummaries,
    productUsage,
    eventModuleOptions,
    eventUserTypeOptions,
    userKpis,
    activeModuleCount,
    underusedModules,
    mostUsedModule,
    leastUsedModule,
    avgTicketDays,
    adoptionScore,
    decisionInsights,
    totalTrackedEvents,
    eventStatusBreakdown,
    eventSourceBreakdown,
    actionHotspots,
    roleActivity,
    failureRadar,
    staffMix,
    developerWatchlist
  };
}
