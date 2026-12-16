import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToIso,
  classifyAndSortMovies,
  deduplicateMovies,
  formatIsoReleaseDate,
  getTodayIsoInTimeZone,
  parseReleaseDateToIso,
} from '../src/lib/movieCatalog.ts';
import type { Movie } from '../src/data/Movies.ts';

function makeMovie(overrides: Partial<Movie>): Movie {
  return {
    id: Math.floor(Math.random() * 100000),
    title: 'Sample Film',
    year: '2026',
    rating: 7.5,
    voteCount: 5000,
    popularity: 100,
    genres: ['Drama'],
    poster: 'https://example.com/poster.jpg',
    synopsis: 'A detailed film synopsis for testing.',
    runtime: '2h 00m',
    releaseDate: 'December 16, 2026',
    releaseDateIso: '2026-12-16',
    director: 'Jane Doe',
    cast: [],
    ...overrides,
  };
}

test('movie releasing today is eligible for New Releases and excluded from Coming Soon', () => {
  const now = new Date('2026-12-16T15:00:00Z');
  const todayFilm = makeMovie({
    id: 1,
    title: 'Opening Today',
    releaseDate: 'December 16, 2026',
    releaseDateIso: '2026-12-16',
  });

  const newReleases = classifyAndSortMovies([todayFilm], 'now_playing', { now });
  const upcoming = classifyAndSortMovies([todayFilm], 'upcoming', { now });

  assert.equal(newReleases.length, 1);
  assert.equal(newReleases[0].title, 'Opening Today');
  assert.equal(upcoming.length, 0);
});

test('movie releasing tomorrow appears in Coming Soon and not in New Releases', () => {
  const now = new Date('2026-12-16T15:00:00Z');
  const tomorrowFilm = makeMovie({
    id: 2,
    title: 'Opening Tomorrow',
    releaseDate: 'December 17, 2026',
    releaseDateIso: '2026-12-17',
    rating: 0,
    voteCount: 0,
  });

  const newReleases = classifyAndSortMovies([tomorrowFilm], 'now_playing', { now });
  const upcoming = classifyAndSortMovies([tomorrowFilm], 'upcoming', { now });

  assert.equal(newReleases.length, 0);
  assert.equal(upcoming.length, 1);
  assert.equal(upcoming[0].title, 'Opening Tomorrow');
});

test('recently released movies are ordered newest release date first', () => {
  const now = new Date('2026-12-16T15:00:00Z');
  const older = makeMovie({ id: 10, title: 'November Hit', releaseDateIso: '2026-11-10' });
  const newer = makeMovie({ id: 11, title: 'December Hit', releaseDateIso: '2026-12-10' });
  const today = makeMovie({ id: 12, title: 'Today Premiere', releaseDateIso: '2026-12-16' });

  const newReleases = classifyAndSortMovies([older, newer, today], 'now_playing', { now });
  assert.deepEqual(
    newReleases.map((m) => m.title),
    ['Today Premiere', 'December Hit', 'November Hit']
  );
});

test('postponed movie moves back to Coming Soon when release date shifts to future', () => {
  const now = new Date('2026-12-16T15:00:00Z');
  const original = makeMovie({ id: 20, title: 'Shifted Feature', releaseDateIso: '2026-12-15' });
  const postponed = { ...original, releaseDateIso: '2027-03-05', releaseDate: 'March 5, 2027' };

  assert.equal(classifyAndSortMovies([original], 'now_playing', { now }).length, 1);
  assert.equal(classifyAndSortMovies([original], 'upcoming', { now }).length, 0);

  assert.equal(classifyAndSortMovies([postponed], 'now_playing', { now }).length, 0);
  const upcomingAfterPostpone = classifyAndSortMovies([postponed], 'upcoming', { now });
  assert.equal(upcomingAfterPostpone.length, 1);
  assert.equal(upcomingAfterPostpone[0].year, '2027');
});

test('movie without release date is excluded from date-sensitive shelves', () => {
  const now = new Date('2026-12-16T15:00:00Z');
  const undated = makeMovie({
    id: 30,
    title: 'Untitled Project',
    year: 'TBA',
    releaseDate: 'TBA',
    releaseDateIso: undefined,
  });

  assert.equal(classifyAndSortMovies([undated], 'now_playing', { now }).length, 0);
  assert.equal(classifyAndSortMovies([undated], 'upcoming', { now }).length, 0);
  assert.equal(formatIsoReleaseDate(undefined), 'TBA');
  assert.equal(parseReleaseDateToIso('TBA'), null);
});

test('December 31 to January 1 transition and timezone boundaries work accurately', () => {
  // Dec 31 2026 22:00 UTC is already Jan 1 2027 07:00 in Asia/Tokyo, still Dec 31 in America/New_York
  const boundaryMoment = new Date('2026-12-31T22:00:00Z');
  assert.equal(getTodayIsoInTimeZone(boundaryMoment, 'America/New_York'), '2026-12-31');
  assert.equal(getTodayIsoInTimeZone(boundaryMoment, 'Asia/Tokyo'), '2027-01-01');
  assert.equal(addDaysToIso('2026-12-31', 1), '2027-01-01');

  const jan1Film = makeMovie({
    id: 40,
    title: 'New Year Premiere',
    releaseDateIso: '2027-01-01',
    releaseDate: 'January 1, 2027',
  });

  // In New York on Dec 31 -> Coming Soon
  assert.equal(
    classifyAndSortMovies([jan1Film], 'upcoming', {
      now: boundaryMoment,
      timeZone: 'America/New_York',
    }).length,
    1
  );
  // In Tokyo on Jan 1 -> New Releases
  assert.equal(
    classifyAndSortMovies([jan1Film], 'now_playing', {
      now: boundaryMoment,
      timeZone: 'Asia/Tokyo',
    }).length,
    1
  );
});

test('regional release dates override default global date when region is specified', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  const regionalFilm = makeMovie({
    id: 50,
    title: 'Regional Rollout',
    releaseDateIso: '2026-12-20',
    regionalReleases: {
      GB: '2026-12-12',
      US: '2026-12-20',
    },
  });

  assert.equal(
    classifyAndSortMovies([regionalFilm], 'now_playing', { now, region: 'GB' }).length,
    1
  );
  assert.equal(classifyAndSortMovies([regionalFilm], 'upcoming', { now, region: 'US' }).length, 1);
});

test('top rated enforces vote-count qualification and deduplication removes overlapping entries', () => {
  const outlier = makeMovie({ id: 60, title: 'One Vote Wonder', rating: 9.9, voteCount: 2 });
  const classicA = makeMovie({ id: 61, title: 'Acclaimed Classic', rating: 9.1, voteCount: 50000 });
  const classicB = makeMovie({ id: 62, title: 'Modern Gem', rating: 8.8, voteCount: 40000 });
  const classicC = makeMovie({ id: 63, title: 'Cinema Study', rating: 8.7, voteCount: 30000 });
  const classicD = makeMovie({ id: 64, title: 'Festival Hit', rating: 8.6, voteCount: 20000 });
  const classicE = makeMovie({ id: 65, title: 'Critics Pick', rating: 8.5, voteCount: 15000 });
  const classicF = makeMovie({ id: 66, title: 'Audience Favorite', rating: 8.4, voteCount: 12000 });
  const dup = makeMovie({ id: 999, title: 'Acclaimed Classic', rating: 9.1, voteCount: 50000 });

  const deduped = deduplicateMovies([classicA, dup]);
  assert.equal(deduped.length, 1);

  const topRated = classifyAndSortMovies(
    [outlier, classicA, classicB, classicC, classicD, classicE, classicF, dup],
    'toprated',
    { minVoteCount: 300 }
  );
  assert.equal(
    topRated.some((m) => m.title === 'One Vote Wonder'),
    false
  );
  assert.equal(topRated[0].title, 'Acclaimed Classic');
});

test('top rated preserves confidence ranking against low-sample hype outliers and excludes unreleased titles', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  const futureFilm = makeMovie({
    id: 70,
    title: 'Unreleased Hype',
    rating: 9.8,
    voteCount: 5000,
    releaseDateIso: '2026-12-25',
  });
  const thinSampleFilm = makeMovie({
    id: 71,
    title: 'Thin Sample 9.0',
    rating: 9.0,
    voteCount: 350,
    releaseDateIso: '2026-06-01',
  });
  const shawshank = makeMovie({
    id: 72,
    title: 'Established Classic',
    rating: 8.7,
    voteCount: 27000,
    releaseDateIso: '1994-09-23',
  });

  const ordered = classifyAndSortMovies([futureFilm, thinSampleFilm, shawshank], 'toprated', {
    now,
    minVoteCount: 300,
  });
  assert.equal(
    ordered.some((m) => m.title === 'Unreleased Hype'),
    false
  );
  assert.equal(ordered[0].title, 'Established Classic');
});
