const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = async (endpoint, options = {}) => {
  const { headers, ...rest } = options;
  const url = `${API_URL}${endpoint}`;
  const defaultHeaders = options.body instanceof FormData
    ? { ...headers }
    : { 'Content-Type': 'application/json', ...headers };

  try {
    let response = await fetch(url, { ...rest, credentials: 'include', headers: defaultHeaders });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.error || `API error: ${response.status}`);
      error.status = response.status;
      throw error;
    }

    return await response.json();
  } catch (error) {
    console.error(`API Fetch Error [${endpoint}]:`, error);
    throw error;
  }
};

const selectedMonth = () => localStorage.getItem('finset-month') || new Date().toISOString().slice(0, 7);
export const fetchSafeToSpend = (month = selectedMonth()) => api(`/transactions/safe-to-spend?month=${month}`);
export const fetchMonthComparison = (month = selectedMonth()) => api(`/transactions/compare-month?month=${month}`);
export const fetchTransactions = (params = {}) => {
  const queryString = new URLSearchParams({ ...params, month: params.month || selectedMonth() }).toString();
  return api(`/transactions?${queryString}`);
};
let profileRequest;
export const fetchProfile = () => {
  if (!profileRequest) {
    profileRequest = api('/auth/me').finally(() => {
      profileRequest = undefined;
    });
  }
  return profileRequest;
};
export const updateProfile = (data) => api('/auth/profile', {
  method: 'PATCH',
  body: JSON.stringify(data)
});
export const signup = (username, password, displayName) => api('/auth/signup', {
  method: 'POST',
  body: JSON.stringify({ username, password, displayName })
});
export const login = (username, password) => api('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ username, password })
});
export const addTransaction = (data) => api('/transactions', { method: 'POST', body: JSON.stringify(data) });
export const updateTransaction = (id, data) => api(`/transactions/${id}`, {
  method: 'PATCH',
  body: JSON.stringify(data)
});
export const deleteTransaction = (id) => api(`/transactions/${id}`, { method: 'DELETE' });
export const restoreTransaction = (id) => api(`/transactions/${id}/restore`, { method: 'PATCH' });
export const importCSV = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api('/transactions/import-csv', {
    method: 'POST',
    body: formData
  });
};

export default api;
