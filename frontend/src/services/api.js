import axios from 'axios';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Extract a readable error message from an Axios error response.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.detail) {
    return typeof error.response.data.detail === 'string'
      ? error.response.data.detail
      : fallback;
  }
  if (error?.code === 'ERR_NETWORK') {
    return `Cannot reach the LinkLite backend at ${API_BASE_URL}. Make sure the FastAPI server is running.`;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

/**
 * Copy text to clipboard with a textarea fallback.
 */
export async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!copied) {
    throw new Error('Copy failed');
  }
  return true;
}

/**
 * Check backend health and SQLite connectivity.
 */
export async function checkHealth() {
  const { data } = await api.get('/api/health');
  return data;
}

/**
 * Create a new shortened URL.
 */
export async function shortenUrl({ originalUrl, customAlias }) {
  const payload = { original_url: originalUrl.trim() };
  if (customAlias && customAlias.trim()) {
    payload.custom_alias = customAlias.trim();
  }
  const { data } = await api.post('/api/shorten', payload);
  return data;
}

/**
 * Fetch shortened URLs with optional search and sorting.
 */
export async function getUrls({ search = '', sortBy = 'created_at', order = 'desc' } = {}) {
  const params = { sort_by: sortBy, order };
  if (search && search.trim()) {
    params.search = search.trim();
  }
  const { data } = await api.get('/api/urls', { params });
  return data;
}

/**
 * Fetch a single shortened URL by ID.
 */
export async function getUrlById(id) {
  const { data } = await api.get(`/api/urls/${id}`);
  return data;
}

/**
 * Delete a shortened URL by ID.
 */
export async function deleteUrl(id) {
  const { data } = await api.delete(`/api/urls/${id}`);
  return data;
}

/**
 * Fetch dashboard overview analytics.
 */
export async function getAnalyticsOverview() {
  const { data } = await api.get('/api/analytics/overview');
  return data;
}

/**
 * Fetch analytics breakdown for a specific URL ID.
 */
export async function getUrlAnalytics(id) {
  const { data } = await api.get(`/api/analytics/${id}`);
  return data;
}

/**
 * Fetch full click history for a specific URL ID.
 */
export async function getUrlClickHistory(id) {
  const { data } = await api.get(`/api/analytics/${id}/clicks`);
  return data;
}

export default api;
