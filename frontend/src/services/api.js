// In production, BASE_URL uses VITE_API_URL if defined, or relative path '' when served together
const BASE_URL = import.meta.env.VITE_API_URL || '';

export async function fetchJson(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(errorBody.detail || `Request failed with status ${res.status}`);
  }

  return res.json();
}

export const api = {
  // System & Supabase PostgreSQL Health
  getHealth: () => fetchJson('/api/health'),

  // Analytics & Dashboard Visualizations
  getSummary: () => fetchJson('/api/analytics/summary'),
  getArAging: () => fetchJson('/api/analytics/ar-aging'),
  getApAging: () => fetchJson('/api/analytics/ap-aging'),
  getMonthlyCashflow: () => fetchJson('/api/analytics/monthly-cashflow'),
  getCumulativeCashflow: () => fetchJson('/api/analytics/cumulative-cashflow'),
  getExpenseCategories: () => fetchJson('/api/analytics/expense-categories'),
  getPaymentMethods: () => fetchJson('/api/analytics/payment-methods'),
  getTopParties: (limit = 8) => fetchJson(`/api/analytics/top-parties?limit=${limit}`),
  getArRiskMatrix: () => fetchJson('/api/analytics/ar-risk-matrix'),
  getPipelineQuality: () => fetchJson('/api/analytics/pipeline-quality'),
  getAuditTrail: (params = {}) => {
    const sp = new URLSearchParams();
    if (params.event_type) sp.set('event_type', params.event_type);
    if (params.search) sp.set('search', params.search);
    if (params.limit) sp.set('limit', params.limit);
    return fetchJson(`/api/analytics/audit-trail?${sp.toString()}`);
  },
  getOverdueItems: () => fetchJson('/api/analytics/overdue-items'),
  getEntityMappings: () => fetchJson('/api/analytics/entity-mappings'),
};
