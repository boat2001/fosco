export const normalizeText = (value) => String(value || '').trim().toLowerCase();

export const toTitle = (value) =>
  String(value || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

export const parseMetricNumber = (value) => {
  const match = String(value || '').match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
};

export const percent = (count, total) => {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((count / total) * 100)));
};

export const chartRangeFromSelection = (range) => {
  if (range.includes('7')) return 'week';
  if (range.includes('90')) return 'year';
  return 'month';
};

export const toValidDate = (value) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const isWithinDays = (value, days) => {
  const date = toValidDate(value);
  if (!date) return false;
  const threshold = Date.now() - days * 24 * 60 * 60 * 1000;
  return date.getTime() >= threshold;
};

export const formatRoleLabel = (role) => {
  if (!role) return '';
  return role
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const donutStyle = (split) => {
  const total = split.reduce((sum, item) => sum + item.value, 0) || 1;
  let acc = 0;
  const stops = split.map((item) => {
    const start = (acc / total) * 100;
    acc += item.value;
    const end = (acc / total) * 100;
    return `${item.color} ${start}% ${end}%`;
  });
  return `conic-gradient(${stops.join(', ')})`;
};
