import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

/**
 * GETs `path` and tracks loading/error. `deps` controls refetching; `reload`
 * re-runs the same request (after a mutation, say).
 */
export function useApi(path, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    // A null path means "nothing to fetch" (creating a new record, say).
    // Without clearing the flag, `loading` would stay true forever.
    if (!path) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get(path, { signal: controller.signal })
      .then((res) => setData(res))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, nonce, ...deps]);

  return { data, error, loading, reload };
}
