interface CacheEntry<T> {
  value: T;
  savedAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const MAX_ENTRIES = 120;

export function getCached<T>(
  key: string,
  maxAgeMs?: number,
): { value: T; fresh: boolean; savedAt: number } | null {
  const entry = store.get(key);
  if (!entry) return null;
  const age = Date.now() - entry.savedAt;
  const fresh = maxAgeMs !== undefined ? age <= maxAgeMs : true;
  return { value: entry.value as T, fresh, savedAt: entry.savedAt };
}

export function setCached<T>(key: string, value: T): void {
  if (store.size >= MAX_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) store.delete(oldestKey);
  }
  store.set(key, { value, savedAt: Date.now() });
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of Array.from(store.keys())) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function clearAllCache(): void {
  store.clear();
}
