import { API_PREFIX } from '@/core/config';
import { ApiError, STATUS_BY_CODE } from './errors';

export const apiUrl = (path) => `${API_PREFIX}${path}`;

const unauthorizedListeners = new Set();

export const onUnauthorized = (listener) => {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
};

const encodeBody = (body) => {
  if (body === undefined) return { headers: undefined, payload: undefined };
  if (body instanceof FormData) return { headers: undefined, payload: body };
  return { headers: { 'Content-Type': 'application/json' }, payload: JSON.stringify(body) };
};

const parseJson = async (res) => {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

export async function request(method, path, body, { keepalive = false } = {}) {
  const { headers, payload } = encodeBody(body);

  let res;
  try {
    res = await fetch(apiUrl(path), { method, credentials: 'include', headers, body: payload, keepalive });
  } catch {
    throw new ApiError(0, 'NETWORK');
  }

  const json = await parseJson(res);
  const code = json && typeof json === 'object' ? json.responseStatus : undefined;
  const details = json?.body ?? null;

  if (!res.ok) {
    if ((res.status === 401 || res.status === 403) && !code) {
      unauthorizedListeners.forEach((listener) => listener());
    }
    throw new ApiError(res.status, code ?? `HTTP_${res.status}`, details);
  }

  if (code && code !== 'OK') {
    throw new ApiError(STATUS_BY_CODE[code] ?? 400, code, details);
  }

  return json && typeof json === 'object' && 'body' in json ? json.body : null;
}

export const http = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body, options) => request('PUT', path, body, options),
  delete: (path) => request('DELETE', path),
};
