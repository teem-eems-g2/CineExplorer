import type { DiscoveryCategory } from '@/lib/movieCatalog';

export const CATEGORY_REVALIDATE_SECONDS: Record<DiscoveryCategory, number> = {
  now_playing: 900, // 15 minutes
  upcoming: 900, // 15 minutes
  trending: 1800, // 30 minutes
  toprated: 21600, // 6 hours
};

export interface CacheEntry<T> {
  data: T;
  fetchedAt: number;
  expiresAt: number;
  source: string;
}

export interface ResilientResult<T> {
  data: T;
  source: string;
  fetchedAt: number;
  expiresAt: number;
  stale: boolean;
  degraded: boolean;
  cacheState: 'hit' | 'miss' | 'revalidated' | 'stale-fallback';
  error?: string;
}

const store = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

export function getCacheEntry<T>(key: string): CacheEntry<T> | undefined {
  return store.get(key) as CacheEntry<T> | undefined;
}

export function clearMovieCache(): void {
  store.clear();
  inFlight.clear();
}

export interface ResilientFetchOptions<T> {
  key: string;
  ttlMs: number;
  now?: number;
  forceRefresh?: boolean;
  fetcher: () => Promise<{ data: T; source: string }>;
  isValid?: (data: T) => boolean;
}

/**
 * Resolve data with TTL caching, concurrent in-flight request coalescing,
 * and automatic stale-while-error preservation if the upstream provider fails.
 */
export async function resolveWithResilientCache<T>(
  options: ResilientFetchOptions<T>
): Promise<ResilientResult<T>> {
  const {
    key,
    ttlMs,
    now = Date.now(),
    forceRefresh = false,
    fetcher,
    isValid = (d) => (Array.isArray(d) ? d.length > 0 : Boolean(d)),
  } = options;

  const existing = store.get(key) as CacheEntry<T> | undefined;

  if (!forceRefresh && existing && now < existing.expiresAt) {
    return {
      data: existing.data,
      source: existing.source,
      fetchedAt: existing.fetchedAt,
      expiresAt: existing.expiresAt,
      stale: false,
      degraded: false,
      cacheState: 'hit',
    };
  }

  // Coalesce identical concurrent upstream calls
  let promise = inFlight.get(key) as Promise<ResilientResult<T>> | undefined;
  if (!promise) {
    promise = (async () => {
      try {
        const result = await fetcher();
        if (!isValid(result.data)) {
          throw new Error('Upstream returned empty collection');
        }
        const timestamp = options.now ?? Date.now();
        const entry: CacheEntry<T> = {
          data: result.data,
          source: result.source,
          fetchedAt: timestamp,
          expiresAt: timestamp + ttlMs,
        };
        store.set(key, entry);
        return {
          data: entry.data,
          source: entry.source,
          fetchedAt: entry.fetchedAt,
          expiresAt: entry.expiresAt,
          stale: false,
          degraded: false,
          cacheState: existing ? 'revalidated' : 'miss',
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upstream fetch failed';
        if (existing) {
          return {
            data: existing.data,
            source: existing.source,
            fetchedAt: existing.fetchedAt,
            expiresAt: existing.expiresAt,
            stale: true,
            degraded: true,
            cacheState: 'stale-fallback',
            error: message,
          };
        }
        throw err;
      } finally {
        inFlight.delete(key);
      }
    })();

    inFlight.set(key, promise);
  }

  return promise;
}
