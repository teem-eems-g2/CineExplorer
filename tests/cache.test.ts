import test from 'node:test';
import assert from 'node:assert/strict';
import { clearMovieCache, resolveWithResilientCache } from '../src/lib/movieCache.ts';

test('resilient cache serves fresh hits and coalesces concurrent in-flight requests', async () => {
  clearMovieCache();
  let calls = 0;

  const fetcher = async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 20));
    return { data: ['Movie A', 'Movie B'], source: 'tmdb_live' };
  };

  // Two concurrent cold requests -> 1 upstream call
  const [r1, r2] = await Promise.all([
    resolveWithResilientCache({ key: 'now::US', ttlMs: 60_000, now: 1000, fetcher }),
    resolveWithResilientCache({ key: 'now::US', ttlMs: 60_000, now: 1000, fetcher }),
  ]);

  assert.equal(calls, 1);
  assert.deepEqual(r1.data, ['Movie A', 'Movie B']);
  assert.deepEqual(r2.data, ['Movie A', 'Movie B']);

  // Subsequent hit within TTL -> 0 additional calls
  const r3 = await resolveWithResilientCache({
    key: 'now::US',
    ttlMs: 60_000,
    now: 30_000,
    fetcher,
  });
  assert.equal(calls, 1);
  assert.equal(r3.cacheState, 'hit');
  assert.equal(r3.stale, false);
  assert.equal(r3.degraded, false);
});

test('stale cache automatically revalidates when TTL expires', async () => {
  clearMovieCache();
  let version = 1;

  const fetcher = async () => ({
    data: [`Release v${version++}`],
    source: 'tmdb_live',
  });

  const initial = await resolveWithResilientCache({
    key: 'upcoming::US',
    ttlMs: 10_000,
    now: 1000,
    fetcher,
  });
  assert.deepEqual(initial.data, ['Release v1']);

  // Past TTL -> revalidates to v2
  const refreshed = await resolveWithResilientCache({
    key: 'upcoming::US',
    ttlMs: 10_000,
    now: 12_000,
    fetcher,
  });
  assert.equal(refreshed.cacheState, 'revalidated');
  assert.equal(refreshed.stale, false);
  assert.deepEqual(refreshed.data, ['Release v2']);
});

test('temporary API failure preserves previously cached movie collection', async () => {
  clearMovieCache();

  await resolveWithResilientCache({
    key: 'trending::US',
    ttlMs: 5_000,
    now: 1000,
    fetcher: async () => ({ data: ['Cached Hit 1', 'Cached Hit 2'], source: 'tmdb_live' }),
  });

  const degraded = await resolveWithResilientCache({
    key: 'trending::US',
    ttlMs: 5_000,
    now: 10_000, // expired
    fetcher: async () => {
      throw new Error('429 Too Many Requests');
    },
  });

  assert.equal(degraded.cacheState, 'stale-fallback');
  assert.equal(degraded.stale, true);
  assert.equal(degraded.degraded, true);
  assert.match(degraded.error || '', /429 Too Many Requests/);
  assert.deepEqual(degraded.data, ['Cached Hit 1', 'Cached Hit 2']);
});
