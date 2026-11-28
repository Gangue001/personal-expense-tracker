/* Reads can use a backup host. Writes are sent once to the host that loaded the data. */
(() => {
  function createExpenseClient({ primary = '', fallback = '', fetchImpl = globalThis.fetch } = {}) {
    primary = primary.replace(/\/$/, '');
    fallback = fallback.replace(/\/$/, '');
    let active = primary;
    async function request(path, options = {}) {
      const read = (options.method || 'GET').toUpperCase() === 'GET';
      const origins = read && fallback && fallback !== primary ? [primary, fallback] : [read ? primary : active];
      let failure;
      for (const origin of origins) {
        let response;
        try {
          response = await fetchImpl(`${origin}${path}`, {
            ...options,
            headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
            signal: AbortSignal.timeout(read ? (origin ? 75000 : 20000) : 15000),
          });
        } catch {
          failure = new Error('Cannot reach the server. Select Refresh to try again.');
          continue;
        }
        if (response.status === 204) return null;
        let data;
        try { data = await response.json(); }
        catch {
          failure = new Error('The service is unavailable. Select Refresh to try again.');
          continue;
        }
        if (!response.ok) {
          failure = new Error(data.message || 'Something went wrong. Please try again.');
          if (read && response.status >= 500) continue;
          throw failure;
        }
        active = origin;
        return data;
      }
      throw failure;
    }
    return { request };
  }
  globalThis.createExpenseClient = createExpenseClient;
})();
