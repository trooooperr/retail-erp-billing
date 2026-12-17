const API_BASE = '/api';
const TOKEN_KEY = 'dhairya_auth_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

let onUnauthorizedCallback = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && onUnauthorizedCallback && !path.startsWith('/auth/')) {
    onUnauthorizedCallback();
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Auth
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  changePassword: (payload) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (payload) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),

  // Settings
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  sendTestEmail: () => request('/settings/test-email', { method: 'POST' }),

  // Dealers
  getDealers: (search = '') =>
    request(`/dealers?search=${encodeURIComponent(search)}`),
  createDealer: (payload) =>
    request('/dealers', { method: 'POST', body: JSON.stringify(payload) }),
  updateDealer: (id, payload) =>
    request(`/dealers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteDealer: (id) => request(`/dealers/${id}`, { method: 'DELETE' }),

  // Items
  getItems: (search = '') =>
    request(`/items?search=${encodeURIComponent(search)}`),
  createItem: (payload) =>
    request('/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (id, payload) =>
    request(`/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteItem: (id) => request(`/items/${id}`, { method: 'DELETE' }),
  adjustStock: (id, payload) =>
    request(`/items/${id}/stock`, { method: 'POST', body: JSON.stringify(payload) }),

  // Invoices
  getInvoices: (params = {}) => {
    if (typeof params === 'string') {
      return request(`/invoices?search=${encodeURIComponent(params)}`);
    }
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v))
    ).toString();
    return request(`/invoices${qs ? `?${qs}` : ''}`);
  },
  getInvoice: (id) => request(`/invoices/${id}`),
  createInvoice: (payload) =>
    request('/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  deleteInvoice: (id) => request(`/invoices/${id}`, { method: 'DELETE' }),

  // Stats & Stock Logs
  getStats: () => request('/stats'),
  getSalesReport: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v))
    ).toString();
    return request(`/stats/report${qs ? `?${qs}` : ''}`);
  },
  getStockLogs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/stats/stock-logs${qs ? `?${qs}` : ''}`);
  },
};
