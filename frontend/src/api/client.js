const API_URL = import.meta.env.VITE_API_URL || '';

export function getApiBase() {
  if (typeof window !== 'undefined' && window.__POOL_VISUALISER_API__) {
    return window.__POOL_VISUALISER_API__;
  }
  return API_URL || '';
}

export class ApiError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = 'ApiError';
    this.response = status ? { status } : undefined;
    this.body = body;
  }
}

export async function parseJsonResponse(res) {
  return res.json().catch(() => ({}));
}

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${getApiBase()}${path}`, options);
  return res;
}

export async function throwIfNotOk(res, defaultMsg) {
  if (res.ok) return;
  const data = await parseJsonResponse(res);
  throw new ApiError(data?.error || defaultMsg, { status: res.status, body: data });
}
