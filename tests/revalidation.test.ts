import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAndSortMovies,
  reconcileReleaseTransitions,
  shouldAutoRevalidateFeed,
} from '../src/lib/movieCatalog.ts';
import { resolveWithResilientCache, clearMovieCache } from '../src/lib/movieCache.ts';
import type { Movie } from '../src/data/Movies.ts';

function makeMovie(overrides: Partial<Movie>): Movie {
  return {
    id: Math.floor(Math.random() * 100000),
    title: 'Sample Release',
    year: '2026',
    rating: 7.4,
    voteCount: 1200,
    popularity: 85,
    genres: ['Sci-Fi'],
    poster: 'https://example.com/poster.jpg',
    synopsis: 'A dynamic live catalog film for open-tab transition verification.',
    runtime: '2h 05m',
    releaseDate: 'December 18, 2026',
    releaseDateIso: '2026-12-18',
    director: 'Director Name',
    cast: [],
    ...overrides,
  };
}

test('open tab triggers automatic background revalidation on TTL expiry without focus change', () => {
  const fetchedAt = Date.parse('2026-12-16T12:00:00Z');
  const expiresAt = Date.parse('2026-12-16T12:15:00Z');

  const fresh = shouldAutoRevalidateFeed({
    fetchedAt,
    expiresAt,
    nowMs: Date.parse('2026-12-16T12:03:00Z'),
    staleMs: 5 * 60 * 1000,
    timeZone: 'UTC',
    region: 'US',
    category: 'now_playing',
  });
  assert.equal(fresh.due, false);
  assert.equal(fresh.reason, null);

  const staleByClientWindow = shouldAutoRevalidateFeed({
    fetchedAt,
    expiresAt,
    nowMs: Date.parse('2026-12-16T12:06:00Z'),
    staleMs: 5 * 60 * 1000,
    timeZone: 'UTC',
    region: 'US',
    category: 'now_playing',
  });
  assert.equal(staleByClientWindow.due, true);
  assert.equal(staleByClientWindow.reason, 'expired');

  const staleByServerExpiry = shouldAutoRevalidateFeed({
    fetchedAt,
    expiresAt,
    nowMs: expiresAt,
    staleMs: 60 * 60 * 1000,
    timeZone: 'UTC',
    region: 'US',
    category: 'toprated',
  });
  assert.equal(staleByServerExpiry.due, true);
  assert.equal(staleByServerExpiry.reason, 'expired');
});

test('open tab crossing midnight promotes released movie out of Coming Soon into New Releases', () => {
  const beforeMidnight = new Date('2026-12-17T23:59:30Z');
  const afterMidnight = new Date('2026-12-18T00:00:30Z');

  const openingDec18 = makeMovie({
    id: 990101,
    title: 'Dynamic Release Dec 18',
    releaseDateIso: '2026-12-18',
    releaseDate: 'December 18, 2026',
  });
  const openingDec25 = makeMovie({
    id: 990102,
    title: 'Dynamic Release Dec 25',
    releaseDateIso: '2026-12-25',
    releaseDate: 'December 25, 2026',
  });
  const olderNowPlaying = makeMovie({
    id: 990100,
    title: 'Earlier December Film',
    releaseDateIso: '2026-12-01',
    releaseDate: 'December 1, 2026',
  });

  // Before midnight UTC, upcoming still holds both Dec 18 & Dec 25
  const preDecision = shouldAutoRevalidateFeed({
    fetchedAt: Date.parse('2026-12-17T23:58:00Z'),
    expiresAt: Date.parse('2026-12-18T00:13:00Z'),
    nowMs: beforeMidnight.getTime(),
    staleMs: 5 * 60 * 1000,
    timeZone: 'UTC',
    region: 'US',
    category: 'upcoming',
    upcomingMovies: [openingDec18, openingDec25],
  });
  assert.equal(preDecision.due, false);

  // Immediately after 00:00 UTC, open tab detects calendar rollover & promotes Dec 18 title
  const postDecision = shouldAutoRevalidateFeed({
    fetchedAt: Date.parse('2026-12-17T23:58:00Z'),
    expiresAt: Date.parse('2026-12-18T00:13:00Z'),
    nowMs: afterMidnight.getTime(),
    staleMs: 5 * 60 * 1000,
    timeZone: 'UTC',
    region: 'US',
    category: 'upcoming',
    upcomingMovies: [openingDec18, openingDec25],
  });
  assert.equal(postDecision.due, true);
  assert.equal(postDecision.reason, 'date_rollover');

  const transitioned = reconcileReleaseTransitions({
    nowPlaying: [olderNowPlaying],
    upcoming: [openingDec18, openingDec25],
    now: afterMidnight,
    timeZone: 'UTC',
    region: 'US',
  });
  assert.deepEqual(transitioned.transitionedIds, [990101]);
  assert.deepEqual(
    transitioned.upcoming.map((m) => m.id),
    [990102]
  );
  assert.equal(transitioned.nowPlaying[0].id, 990101);
});

test('regional release criteria transitions UK ahead of US at regional date boundary', () => {
  // 2026-12-17T23:00:00Z -> 2026-12-17 in New York (18:00 EST), already 2026-12-17 in London (23:00 GMT)
  const checkInstant = new Date('2026-12-17T23:00:00Z');
  const staggeredFilm = makeMovie({
    id: 990202,
    title: 'Staggered Premiere',
    releaseDateIso: '2026-12-18',
    regionalReleases: {
      GB: '2026-12-17',
      US: '2026-12-18',
    },
  });

  const ukResult = reconcileReleaseTransitions({
    nowPlaying: [],
    upcoming: [staggeredFilm],
    now: checkInstant,
    timeZone: 'Europe/London',
    region: 'GB',
  });
  assert.deepEqual(ukResult.transitionedIds, [990202]);
  assert.equal(ukResult.upcoming.length, 0);
  assert.equal(ukResult.nowPlaying[0].id, 990202);

  const usResult = reconcileReleaseTransitions({
    nowPlaying: [],
    upcoming: [staggeredFilm],
    now: checkInstant,
    timeZone: 'America/New_York',
    region: 'US',
  });
  assert.deepEqual(usResult.transitionedIds, []);
  assert.equal(usResult.upcoming.length, 1);
  assert.equal(usResult.nowPlaying.length, 0);
});

test('new upstream provider title surfaces dynamically after TTL without modifying static catalog', async () => {
  clearMovieCache();
  let upstreamList = [
    makeMovie({
      id: 880001,
      title: 'Existing Provider Release',
      releaseDateIso: '2026-12-10',
    }),
  ];

  const t0 = Date.parse('2026-12-16T10:00:00Z');
  const firstFetch = await resolveWithResilientCache({
    key: 'live::now_playing::US',
    ttlMs: 900_000,
    now: t0,
    fetcher: async () => ({
      source: 'tmdb_live',
      data: classifyAndSortMovies(upstreamList, 'now_playing', {
        now: new Date(t0),
        timeZone: 'UTC',
        region: 'US',
      }),
    }),
  });
  assert.equal(firstFetch.data.length, 1);

  // Upstream provider publishes a brand new title without any Movies.ts edit or redeploy
  upstreamList = [
    ...upstreamList,
    makeMovie({
      id: 880999,
      title: 'Brand New Dynamic Arrival',
      releaseDateIso: '2026-12-16',
    }),
  ];

  const t1 = t0 + 901_000;
  const secondFetch = await resolveWithResilientCache({
    key: 'live::now_playing::US',
    ttlMs: 900_000,
    now: t1,
    fetcher: async () => ({
      source: 'tmdb_live',
      data: classifyAndSortMovies(upstreamList, 'now_playing', {
        now: new Date(t1),
        timeZone: 'UTC',
        region: 'US',
      }),
    }),
  });

  assert.equal(secondFetch.cacheState, 'revalidated');
  assert.equal(secondFetch.data.length, 2);
  assert.equal(secondFetch.data[0].id, 880999);
});
