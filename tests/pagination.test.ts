import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAndSortMovies,
  getAvailableYears,
  mergeUniqueMovies,
} from '../src/lib/movieCatalog.ts';
import type { Movie } from '../src/data/Movies.ts';

function makeMovie(overrides: Partial<Movie>): Movie {
  return {
    id: Math.floor(Math.random() * 1000000),
    title: 'Sample Paginated Film',
    year: '2026',
    rating: 7.5,
    voteCount: 2500,
    popularity: 95,
    genres: ['Sci-Fi'],
    poster: 'https://image.tmdb.org/t/p/w500/sample.jpg',
    synopsis: 'Sample synopsis for multi-page discovery testing.',
    runtime: '2h 00m',
    releaseDate: 'December 12, 2026',
    releaseDateIso: '2026-12-12',
    director: 'Director Name',
    cast: [],
    ...overrides,
  };
}

test('mergeUniqueMovies preserves existing order and removes cross-page duplicates', () => {
  const page1 = [
    makeMovie({ id: 1001, title: 'Alpha Dawn', year: '2026' }),
    makeMovie({ id: 1002, title: 'Beta Horizon', year: '2026' }),
  ];
  const page2 = [
    makeMovie({ id: 1002, title: 'Beta Horizon', year: '2026' }), // exact ID boundary duplicate
    makeMovie({ id: 9999, title: 'Alpha Dawn', year: '2026' }), // cross-endpoint title+year duplicate
    makeMovie({ id: 1003, title: 'Gamma Orbit', year: '2026' }),
  ];

  const merged = mergeUniqueMovies(page1, page2);
  assert.deepEqual(
    merged.map((m) => m.id),
    [1001, 1002, 1003]
  );
});

test('enforceWindow prevents outdated films from padding deeper New Releases pages', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  const recent = makeMovie({
    id: 2001,
    title: 'Recent December Release',
    releaseDateIso: '2026-12-10',
  });
  const outdated = makeMovie({
    id: 2002,
    title: 'Old 2020 Catalog Item',
    releaseDateIso: '2020-05-01',
    year: '2020',
  });

  const strict = classifyAndSortMovies([recent, outdated], 'now_playing', {
    now,
    newReleaseWindowDays: 180,
    enforceWindow: true,
    limit: 24,
  });

  assert.equal(strict.length, 1);
  assert.equal(strict[0].id, 2001);
});

test('strictVoteFloor prevents low-vote titles from padding Top Rated pages', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  const highConfidence = makeMovie({
    id: 3001,
    title: 'High Vote Classic',
    rating: 8.8,
    voteCount: 15000,
    releaseDateIso: '2022-03-10',
  });
  const lowConfidence = makeMovie({
    id: 3002,
    title: 'Low Vote Outlier',
    rating: 9.5,
    voteCount: 45,
    releaseDateIso: '2026-11-01',
  });

  const strict = classifyAndSortMovies([highConfidence, lowConfidence], 'toprated', {
    now,
    minVoteCount: 1000,
    strictVoteFloor: true,
    preserveProviderOrder: true,
    limit: 24,
  });

  assert.equal(strict.length, 1);
  assert.equal(strict[0].id, 3001);
});

test('getAvailableYears provides multi-decade historical range for TMDB Discover filtering', () => {
  const years = getAvailableYears([], new Date('2026-12-16T00:00:00Z'));
  assert.ok(years.includes('2026'));
  assert.ok(years.includes('2010'));
  assert.ok(years.includes('1995'));
  assert.ok(Number(years[0]) >= 2026);
});
