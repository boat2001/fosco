import { normalizeText } from './format';

export const getEventUserKey = (event) => {
  if (event?.userId) return String(event.userId);
  const fallback = `${normalizeText(event?.userType)}:${normalizeText(event?.userRole)}`;
  return fallback !== ':' ? fallback : '';
};

export const deriveEventRoute = (event) => {
  if (!event) return null;
  const lower = `${event.title || ''} ${event.detail || ''} ${event.module || ''}`.toLowerCase();
  const howfarHost = import.meta.env.VITE_HOWFAR_BASE_URL || 'http://localhost:5173';
  const adboardHost = import.meta.env.VITE_ADBOARD_BASE_URL || 'http://localhost:5174';
  if (lower.includes('approval') || lower.includes('committee') || lower.includes('staff')) {
    return `${adboardHost}/principal/dashboard`;
  }
  if (lower.includes('fee') || lower.includes('payment')) {
    return `${howfarHost}/fees`;
  }
  if (lower.includes('ticket') || lower.includes('ticketing')) {
    return `${howfarHost}/members-chat`;
  }
  if (lower.includes('announcement')) {
    return `${howfarHost}/announcements`;
  }
  if (lower.includes('admission')) {
    return `${howfarHost}/admission`;
  }
  return `${howfarHost}/student-dashboard`;
};

export const inferProduct = (moduleName = '') => {
  const signal = normalizeText(moduleName);
  if (!signal) return 'core';
  if (
    signal.includes('admission') ||
    signal.includes('fees') ||
    signal.includes('academics') ||
    signal.includes('chat') ||
    signal.includes('announcement') ||
    signal.includes('notification')
  ) {
    return 'howfar';
  }
  if (
    signal.includes('approval') ||
    signal.includes('staff') ||
    signal.includes('committee') ||
    signal.includes('system') ||
    signal.includes('reconciliation') ||
    signal.includes('it') ||
    signal.includes('registry')
  ) {
    return 'adboard';
  }
  if (signal.includes('godview')) return 'godview';
  return 'core';
};
