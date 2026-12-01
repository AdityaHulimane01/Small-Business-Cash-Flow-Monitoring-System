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
  // System Health
  getHealth: () => fetchJson('/api/health'),

  // Analytics & Dashboard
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

  // Invoices (Receivables)
  getInvoices: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.status) searchParams.set('status', params.status);
    if (params.search) searchParams.set('search', params.search);
    if (params.include_duplicates !== undefined) searchParams.set('include_duplicates', params.include_duplicates);
    return fetchJson(`/api/invoices?${searchParams.toString()}`);
  },
  getInvoice: (id) => fetchJson(`/api/invoices/${id}`),
  createInvoice: (data) => fetchJson('/api/invoices', { method: 'POST', body: JSON.stringify(data) }),
  updateInvoice: (id, data) => fetchJson(`/api/invoices/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInvoice: (id) => fetchJson(`/api/invoices/${id}`, { method: 'DELETE' }),
  recordInvoicePayment: (id, paymentData) => fetchJson(`/api/invoices/${id}/pay`, {
    method: 'POST',
    body: JSON.stringify(paymentData),
  }),

  // Bills (Payables)
  getBills: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.status) searchParams.set('status', params.status);
    if (params.category) searchParams.set('category', params.category);
    if (params.search) searchParams.set('search', params.search);
    return fetchJson(`/api/bills?${searchParams.toString()}`);
  },
  createBill: (data) => fetchJson('/api/bills', { method: 'POST', body: JSON.stringify(data) }),
  updateBill: (id, data) => fetchJson(`/api/bills/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBill: (id) => fetchJson(`/api/bills/${id}`, { method: 'DELETE' }),
  recordBillPayment: (id, paymentData) => {
    const query = new URLSearchParams({
      amount: paymentData.amount,
      payment_method: paymentData.payment_method || 'BANK_TRANSFER',
      reference_no: paymentData.reference_no || '',
      notes: paymentData.notes || '',
    });
    return fetchJson(`/api/bills/${id}/pay?${query.toString()}`, { method: 'POST' });
  },

  // Parties & Normalization
  getParties: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.entity_type) searchParams.set('entity_type', params.entity_type);
    if (params.search) searchParams.set('search', params.search);
    return fetchJson(`/api/parties?${searchParams.toString()}`);
  },
  createParty: (data) => fetchJson('/api/parties', { method: 'POST', body: JSON.stringify(data) }),
  mergeParties: (sourceId, targetId) => fetchJson(`/api/parties/${sourceId}/merge/${targetId}`, { method: 'POST' }),

  // Pipeline & Normalization Center
  getNormalizationStats: () => fetchJson('/api/pipeline/normalization-stats'),
  testFuzzyMatch: (rawName, threshold = 80) => {
    const query = new URLSearchParams({ query_name: rawName, threshold });
    return fetchJson(`/api/pipeline/test-match?${query.toString()}`, { method: 'POST' });
  },
  triggerETL: () => fetchJson('/api/pipeline/run-etl', { method: 'POST' }),

  // Audit Logs
  getAuditLogs: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.invoice_id) searchParams.set('invoice_id', params.invoice_id);
    if (params.event_type) searchParams.set('event_type', params.event_type);
    return fetchJson(`/api/audit?${searchParams.toString()}`);
  },
  getInvoiceAuditTrail: (invoiceId) => fetchJson(`/api/audit/invoice/${invoiceId}`),
};
