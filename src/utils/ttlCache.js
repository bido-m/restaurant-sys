const MAX_CACHE_ENTRIES = 2000;
const store = new Map();
const inflight = new Map();

export const getCache = (key) => {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  // Touch entry on read so hot keys stay cached under high search volume
  store.delete(key);
  store.set(key, entry);
  return entry.value;
};

export const setCache = (key, value, ttlMs = 45_000) => {
  if (store.has(key)) {
    store.delete(key);
  } else if (store.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    store.delete(oldestKey);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
};

export const delCacheByPrefix = (prefix) => {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) {
      inflight.delete(key);
    }
  }
};

export const withCache = async (key, ttlMs, loader) => {
  const cached = getCache(key);
  if (cached !== undefined) return cached;

  // Deduplicate concurrent cold-cache loaders to avoid DB thundering herds
  if (inflight.has(key)) {
    return await inflight.get(key);
  }

  const pending = (async () => {
    const fresh = await loader();
    return setCache(key, fresh, ttlMs);
  })().finally(() => {
    if (inflight.get(key) === pending) {
      inflight.delete(key);
    }
  });

  inflight.set(key, pending);
  return await pending;
};

export const clearAllCache = () => {
  store.clear();
  inflight.clear();
};
