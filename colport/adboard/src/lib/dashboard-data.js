export const toList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

export const toNumber = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.-]/g, "");
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const normalizeMetricKey = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const collectMetricMap = (overview) => {
  const metricMap = new Map();

  const pushEntry = (key, value) => {
    const normalizedKey = normalizeMetricKey(key);
    if (!normalizedKey) return;
    metricMap.set(normalizedKey, toNumber(value));
  };

  const pushObject = (obj) => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
    Object.entries(obj).forEach(([key, value]) => pushEntry(key, value));
  };

  pushObject(overview);
  pushObject(overview?.metrics);
  pushObject(overview?.stats);
  pushObject(overview?.summary);
  pushObject(overview?.totals);

  const list = Array.isArray(overview?.kpis) ? overview.kpis : [];
  list.forEach((item) => {
    if (!item || typeof item !== "object") return;
    const label = item.label || item.name || item.metric || item.key;
    const value = item.value ?? item.amount ?? item.count;
    pushEntry(label, value);
  });

  return metricMap;
};

export const readMetric = (overview, aliases, fallback = 0) => {
  const metricMap = collectMetricMap(overview);
  for (const alias of aliases) {
    const normalized = normalizeMetricKey(alias);
    if (metricMap.has(normalized)) return metricMap.get(normalized);
  }
  return fallback;
};

export const formatCurrency = (value) => `GHS ${Math.round(toNumber(value)).toLocaleString()}`;

export const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString();
};
