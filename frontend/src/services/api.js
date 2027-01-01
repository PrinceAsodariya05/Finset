const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const requestQueue = new Map();

const api = async (endpoint, options = {}) => {
  const { headers, body, ...rest } = options;
  const url = `${API_URL}${endpoint}`;
  const method = (rest.method || 'GET').toUpperCase();
  const deduplicate = method === 'GET';

  const defaultHeaders = body instanceof FormData
    ? { ...headers }
    : { 'Content-Type': 'application/json', ...headers };

  const requestKey = `${method}:${url}`;
  const existing = deduplicate ? requestQueue.get(requestKey) : null;

  if (existing) {
    return existing;
  }

  // Timer to detect slow requests (>3s cold start)
  let slowTimer = setTimeout(() => {
    window.dispatchEvent(new CustomEvent('finset:slow-request', { detail: { endpoint } }));
  }, 3000);

  const promise = (async () => {
    try {
      let response = await fetch(url, { ...rest, credentials: 'include', headers: defaultHeaders });
      clearTimeout(slowTimer);
      window.dispatchEvent(new CustomEvent('finset:request-complete', { detail: { endpoint } }));

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const error = new Error(errorData.error || `API error: ${response.status}`);
        error.status = response.status;
        throw error;
      }
      return await response.json();
    } catch (error) {
      clearTimeout(slowTimer);
      window.dispatchEvent(new CustomEvent('finset:request-complete', { detail: { endpoint } }));
      console.error(`API Fetch Error [${endpoint}]:`, error);
      throw error;
    } finally {
      if (deduplicate) requestQueue.delete(requestKey);
    }
  })();

  if (deduplicate) requestQueue.set(requestKey, promise);
  return promise;
};

const clearRequestQueue = () => {
  requestQueue.clear();
};

const selectedMonth = () => {
  const now = new Date();
  const localMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return localStorage.getItem('finset-month') || localMonth;
};
export const fetchSafeToSpend = (month = selectedMonth()) => api(`/transactions/safe-to-spend?month=${month}`);
export const fetchMonthComparison = (month = selectedMonth()) => api(`/transactions/compare-month?month=${month}`);
export const fetchTransactions = (params = {}) => {
  const queryString = new URLSearchParams({ ...params, month: params.month || selectedMonth() }).toString();
  return api(`/transactions?${queryString}`);
};
export const fetchProfile = () => api('/auth/me');
export const updateProfile = (data) => api('/auth/profile', {
  method: 'PATCH',
  body: JSON.stringify(data)
});
export const signup = (username, password, displayName) => api('/auth/signup', {
  method: 'POST', body: JSON.stringify({ username, password, displayName })
});
export const login = (username, password) => api('/auth/login', {
  method: 'POST', body: JSON.stringify({ username, password })
});
export const addTransaction = (data) => api('/transactions', { method: 'POST', body: JSON.stringify(data) });
export const updateTransaction = (id, data) => api(`/transactions/${id}`, {
  method: 'PATCH', body: JSON.stringify(data)
});
export const deleteTransaction = (id) => api(`/transactions/${id}`, { method: 'DELETE' });
export const restoreTransaction = (id) => api(`/transactions/${id}/restore`, { method: 'PATCH' });
export const importCSV = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api('/transactions/import-csv', {
    method: 'POST', body: formData
  });
};

export default api;
export { clearRequestQueue };