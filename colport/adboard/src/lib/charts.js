// /src/api/charts.js
const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "/api/colport/api";

const buildUrl = (path, params = {}) => {
  const base = API_BASE.endsWith('/') ? API_BASE : `${API_BASE}/`;
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  const url = new URL(normalizedPath, new URL(base, window.location.origin));
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    url.searchParams.set(key, String(value));
  });
  return url.toString();
};

const fetchJson = async (url, options) => {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || "Failed to load chart data");
  }
  return data;
};

export const chartsApi = {
  // Line chart data
  getFeesTrend: async (startDate, endDate, period = 'month') => {
    try {
      const url = buildUrl("/charts/fees-trend", { startDate, endDate, period });
      return await fetchJson(url);
    } catch (error) {
      console.error('Error fetching fees trend:', error);
      throw error;
    }
  },
  
  // Pie chart data
  getPaymentDistribution: async (groupBy = 'payment-status', filters = {}) => {
    try {
      const url = buildUrl("/charts/payment-distribution", { groupBy, ...filters });
      return await fetchJson(url);
    } catch (error) {
      console.error('Error fetching payment distribution:', error);
      throw error;
    }
  },
  
  // Bar chart data
  getCategoryAnalysis: async () => {
    try {
      const url = buildUrl("/charts/category-analysis");
      return await fetchJson(url);
    } catch (error) {
      console.error('Error fetching category analysis:', error);
      throw error;
    }
  },
  
  // Export data
  exportChartData: async (chartType, format, filters = {}) => {
    try {
      const url = buildUrl(`/charts/export/${chartType}`, { format, ...filters });
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to export chart data");
      }
      return response.blob();
    } catch (error) {
      console.error('Error exporting chart data:', error);
      throw error;
    }
  }
};
