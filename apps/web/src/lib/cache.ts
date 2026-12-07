/**
 * Lightweight TTL cache for read-heavy syllabus trees.
 * In production, swap this store with Upstash Redis / Redis Cluster
 * so thousands of concurrent exam-night reads bypass PostgreSQL.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryStore = new Map<string, CacheEntry<unknown>>();

export async function getCachedOrFetch<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const existing = memoryStore.get(key) as CacheEntry<T> | undefined;
  if (existing && existing.expiresAt > now) {
    return existing.value;
  }

  const value = await fetcher();
  memoryStore.set(key, { value, expiresAt: now + ttlSeconds * 1000 });
  return value;
}

export function invalidateCache(prefix: string): void {
  for (const key of memoryStore.keys()) {
    if (key.startsWith(prefix)) {
      memoryStore.delete(key);
    }
  }
}
