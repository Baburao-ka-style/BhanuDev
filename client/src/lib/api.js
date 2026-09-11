/**
 * Thin fetch wrapper. Always sends cookies — the admin session is an httpOnly
 * cookie, so there is no token for JS to attach (or for XSS to steal).
 */
import { demoGet } from './demo.js';

export class ApiError extends Error {
  /** `offline` marks a server that could not be reached at all. */
  constructor(status, message, details, offline = false) {
    super(message);
    this.status = status;
    this.details = details;
    this.offline = offline;
  }
}

const OFFLINE_MESSAGE = 'The server could not be reached from this site.';

/**
 * No API behind this deployment. That happens when the frontend is hosted on
 * its own (Vercel serving client/ as a static site): the request either fails
 * outright or comes back as the host's HTML page instead of JSON. Public reads
 * are then answered from the bundled demo content (lib/demo.js), so the site
 * still renders. Writes, sign-in and admin reads are never faked; they fail
 * with an `offline` error the page can explain.
 *
 * A real API that answers, even with an error, is always taken at its word.
 */
function unreachable(method, path, status) {
  if (method === 'GET') {
    const demo = demoGet(path);
    if (demo === null) throw new ApiError(404, 'Not found');
    if (demo !== undefined) return demo;
  }
  throw new ApiError(status, OFFLINE_MESSAGE, undefined, true);
}

async function request(method, path, body, options = {}) {
  const isForm = body instanceof FormData;

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: isForm ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: options.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return unreachable(method, path, 0);
  }

  if (res.status === 204) return null;

  let payload;
  try {
    payload = await res.json();
  } catch {
    return unreachable(method, path, res.status);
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
