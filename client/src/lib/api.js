/**
 * Thin fetch wrapper. Always sends cookies — the admin session is an httpOnly
 * cookie, so there is no token for JS to attach (or for XSS to steal).
 */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(method, path, body, options = {}) {
  const isForm = body instanceof FormData;

  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: isForm ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    signal: options.signal,
  });

  if (res.status === 204) return null;

  let payload;
  try {
    payload = await res.json();
  } catch {
    throw new ApiError(res.status, `Unexpected response from the server (${res.status})`);
  }

  if (!res.ok) {
    // Surface the first field-level message when there is one — it is far more
    // useful than the generic "Validation failed".
    const detail = payload.details?.[0];
    const message = detail ? `${detail.path}: ${detail.message}` : payload.error;
    throw new ApiError(res.status, message ?? 'Request failed', payload.details);
  }

  return payload;
}

export const api = {
  get: (path, options) => request('GET', path, undefined, options),
  post: (path, body, options) => request('POST', path, body, options),
  patch: (path, body, options) => request('PATCH', path, body, options),
  delete: (path, options) => request('DELETE', path, undefined, options),
};

/** Builds a query string, dropping empty values so the API sees clean params. */
export function qs(params) {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') search.set(k, String(v));
  }
  const s = search.toString();
  return s ? `?${s}` : '';
}
