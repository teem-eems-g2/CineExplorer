import type { Movie } from '@/data/Movies';

export type DiscoveryCategory = 'now_playing' | 'trending' | 'toprated' | 'upcoming';

export interface DiscoveryOptions {
  now?: Date;
  timeZone?: string;
  region?: string;
  newReleaseWindowDays?: number;
  minVoteCount?: number;
  preserveProviderOrder?: boolean;
  enforceWindow?: boolean;
  strictVoteFloor?: boolean;
  limit?: number;
}

const MONTH_MAP: Record<string, string> = {
  january: '01',
  jan: '01',
  february: '02',
  feb: '02',
  march: '03',
  mar: '03',
  april: '04',
  apr: '04',
  may: '05',
  june: '06',
  jun: '06',
  july: '07',
  jul: '07',
  august: '08',
  aug: '08',
  september: '09',
  sep: '09',
  sept: '09',
  october: '10',
  oct: '10',
  november: '11',
  nov: '11',
  december: '12',
  dec: '12',
};

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Parse ISO dates (`YYYY-MM-DD`) or human dates (`July 17, 2026`, `18 Dec 2026`)
 * into a strict `YYYY-MM-DD` calendar string without local timezone shifts.
 */
export function parseReleaseDateToIso(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed === 'N/A' || trimmed === 'TBA' || trimmed === 'Recently Released') {
    return null;
  }

  // Exact or prefixed ISO: YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    if (isValidCalendarDate(Number(y), Number(m), Number(d))) {
      return `${y}-${m}-${d}`;
    }
    return null;
  }

  // Month DD, YYYY (e.g. "July 17, 2026")
  const mdyMatch = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(trimmed);
  if (mdyMatch) {
    const month = MONTH_MAP[mdyMatch[1].toLowerCase()];
    const day = mdyMatch[2].padStart(2, '0');
    const year = mdyMatch[3];
    if (month && isValidCalendarDate(Number(year), Number(month), Number(day))) {
      return `${year}-${month}-${day}`;
    }
  }

  // DD Month YYYY (e.g. "18 Dec 2026")
  const dmyMatch = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = MONTH_MAP[dmyMatch[2].toLowerCase()];
    const year = dmyMatch[3];
    if (month && isValidCalendarDate(Number(year), Number(month), Number(day))) {
      return `${year}-${month}-${day}`;
    }
  }

  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

/**
 * Format `now` as `YYYY-MM-DD` in the requested IANA timezone (default UTC).
 */
export function getTodayIsoInTimeZone(now: Date = new Date(), timeZone = 'UTC'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to UTC if an unsupported timezone string is passed
  }
  return now.toISOString().slice(0, 10);
}

/**
 * Pure calendar day arithmetic on `YYYY-MM-DD` strings (immune to DST / local offsets).
 */
export function addDaysToIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function formatIsoReleaseDate(
  iso?: string | null,
  style: 'long' | 'short' = 'long'
): string {
  if (!iso) return 'TBA';
  const normalized = parseReleaseDateToIso(iso);
  if (!normalized) return 'TBA';
  const [y, m, d] = normalized.split('-').map(Number);
  const monthIdx = m - 1;
  if (style === 'short') {
    return `${SHORT_MONTHS[monthIdx]} ${d}`;
  }
  return `${LONG_MONTHS[monthIdx]} ${d}, ${y}`;
}

export function resolveEffectiveReleaseIso(movie: Movie, region?: string): string | null {
  if (region && region !== 'GLOBAL' && movie.regionalReleases?.[region]) {
    const regional = parseReleaseDateToIso(movie.regionalReleases[region]);
    if (regional) return regional;
  }
  return parseReleaseDateToIso(movie.releaseDateIso || movie.releaseDate);
}

export function isMovieUpcoming(
  movie: Movie,
  now: Date = new Date(),
  timeZone = 'UTC',
  region?: string
): boolean {
  const releaseIso = resolveEffectiveReleaseIso(movie, region);
  if (!releaseIso) return false;
  const todayIso = getTodayIsoInTimeZone(now, timeZone);
  return releaseIso > todayIso;
}

export function isMovieReleasingToday(
  movie: Movie,
  now: Date = new Date(),
  timeZone = 'UTC',
  region?: string
): boolean {
  const releaseIso = resolveEffectiveReleaseIso(movie, region);
  if (!releaseIso) return false;
  return releaseIso === getTodayIsoInTimeZone(now, timeZone);
}

/**
 * Deduplicate movies by ID and normalized title+year, keeping the entry with richer metadata.
 */
export function deduplicateMovies(movies: Movie[]): Movie[] {
  const byId = new Map<string, Movie>();
  const byKey = new Map<string, Movie>();

  const richness = (m: Movie) =>
    (m.releaseDateIso ? 4 : 0) +
    (m.voteCount && m.voteCount > 0 ? 3 : 0) +
    (m.backdrop && m.backdrop !== m.poster ? 2 : 0) +
    (m.synopsis && m.synopsis.length > 40 ? 1 : 0);

  for (const movie of movies) {
    if (!movie || !movie.title) continue;
    const idKey = String(movie.id);
    const titleKey = `${movie.title.trim().toLowerCase()}::${movie.year || ''}`;

    const existingById = byId.get(idKey);
    if (existingById) {
      if (richness(movie) > richness(existingById)) {
        byId.set(idKey, movie);
        byKey.set(titleKey, movie);
      }
      continue;
    }

    const existingByTitle = byKey.get(titleKey);
    if (existingByTitle) {
      if (richness(movie) > richness(existingByTitle)) {
        byId.delete(String(existingByTitle.id));
        byId.set(idKey, movie);
        byKey.set(titleKey, movie);
      }
      continue;
    }

    byId.set(idKey, movie);
    byKey.set(titleKey, movie);
  }

  return Array.from(byId.values());
}

/**
 * Append incoming page items onto an existing movie array while eliminating
 * ID and title+year duplicates and preserving existing card ordering.
 */
export function mergeUniqueMovies(existing: Movie[], incoming: Movie[]): Movie[] {
  const seenIds = new Set<string>();
  const seenTitleYears = new Set<string>();
  const merged: Movie[] = [];

  for (const m of [...existing, ...incoming]) {
    if (!m || !m.title) continue;
    const idKey = String(m.id);
    const titleKey = `${m.title.trim().toLowerCase()}::${m.year || ''}`;
    if (seenIds.has(idKey) || seenTitleYears.has(titleKey)) continue;
    seenIds.add(idKey);
    seenTitleYears.add(titleKey);
    merged.push(m);
  }

  return merged;
}

/**
 * Classify and sort any movie pool into `now_playing`, `trending`, `toprated`, or `upcoming`
 * relative to the given date, timezone, and region.
 */
export function classifyAndSortMovies(
  movies: Movie[],
  category: DiscoveryCategory,
  options: DiscoveryOptions = {}
): Movie[] {
  const {
    now = new Date(),
    timeZone = 'UTC',
    region = 'US',
    newReleaseWindowDays = 270,
    minVoteCount = 300,
    preserveProviderOrder = false,
    enforceWindow = false,
    strictVoteFloor = false,
    limit = 24,
  } = options;

  const unique = deduplicateMovies(movies);
  const todayIso = getTodayIsoInTimeZone(now, timeZone);

  if (category === 'upcoming') {
    return unique
      .map((movie) => ({
        movie,
        releaseIso: resolveEffectiveReleaseIso(movie, region),
      }))
      .filter((entry): entry is { movie: Movie; releaseIso: string } => {
        if (!entry.releaseIso) return false;
        return entry.releaseIso > todayIso;
      })
      .sort((a, b) => {
        if (a.releaseIso !== b.releaseIso) {
          return a.releaseIso < b.releaseIso ? -1 : 1;
        }
        return (b.movie.popularity ?? 0) - (a.movie.popularity ?? 0);
      })
      .slice(0, limit)
      .map((entry) => ({
        ...entry.movie,
        releaseDateIso: entry.releaseIso,
        releaseDate: formatIsoReleaseDate(entry.releaseIso, 'long'),
        year: entry.releaseIso.slice(0, 4),
      }));
  }

  if (category === 'now_playing') {
    const windowStartIso = addDaysToIso(todayIso, -newReleaseWindowDays);

    const releasedWithDates = unique
      .map((movie) => ({
        movie,
        releaseIso: resolveEffectiveReleaseIso(movie, region),
      }))
      .filter((entry): entry is { movie: Movie; releaseIso: string } => {
        if (!entry.releaseIso) return false;
        return entry.releaseIso <= todayIso;
      })
      .sort((a, b) => {
        if (a.releaseIso !== b.releaseIso) {
          return a.releaseIso > b.releaseIso ? -1 : 1;
        }
        return (b.movie.popularity ?? 0) - (a.movie.popularity ?? 0);
      });

    const inWindow = releasedWithDates.filter((entry) => entry.releaseIso >= windowStartIso);
    const chosen = enforceWindow || inWindow.length >= 6 ? inWindow : releasedWithDates;

    return chosen.slice(0, limit).map((entry) => ({
      ...entry.movie,
      releaseDateIso: entry.releaseIso,
      releaseDate: formatIsoReleaseDate(entry.releaseIso, 'long'),
      year: entry.releaseIso.slice(0, 4),
    }));
  }

  if (category === 'toprated') {
    const released = unique.filter((m) => {
      if (m.rating <= 0) return false;
      const iso = resolveEffectiveReleaseIso(m, region);
      return !iso || iso <= todayIso;
    });
    const qualified = released.filter((m) =>
      m.voteCount !== undefined ? m.voteCount >= minVoteCount : true
    );
    const pool = strictVoteFloor || qualified.length >= 6 ? qualified : released;

    if (preserveProviderOrder) {
      return pool.slice(0, limit);
    }

    const bayesian = (m: Movie) => {
      const v = m.voteCount ?? 1500;
      const mMin = 1500;
      const prior = 7.0;
      return (v / (v + mMin)) * m.rating + (mMin / (v + mMin)) * prior;
    };

    return [...pool]
      .sort((a, b) => {
        const diff = bayesian(b) - bayesian(a);
        if (Math.abs(diff) > 0.001) return diff;
        if (b.rating !== a.rating) return b.rating - a.rating;
        return (b.voteCount ?? 0) - (a.voteCount ?? 0);
      })
      .slice(0, limit);
  }

  // trending
  if (preserveProviderOrder) {
    return unique.slice(0, limit);
  }

  return [...unique]
    .sort((a, b) => {
      const isoA = resolveEffectiveReleaseIso(a, region) || '0000-00-00';
      const isoB = resolveEffectiveReleaseIso(b, region) || '0000-00-00';
      const releasedA = isoA <= todayIso ? 1 : 0;
      const releasedB = isoB <= todayIso ? 1 : 0;
      if (releasedA !== releasedB) return releasedB - releasedA;
      const popDiff = (b.popularity ?? 0) - (a.popularity ?? 0);
      if (popDiff !== 0) return popDiff;
      if (isoA !== isoB) return isoB.localeCompare(isoA);
      return b.rating - a.rating;
    })
    .slice(0, limit);
}

/**
 * Compute sorted unique release years dynamically from movie pools + current year.
 */
export function getAvailableYears(movies: Movie[], now: Date = new Date()): string[] {
  const years = new Set<string>();
  for (const m of movies) {
    const iso = resolveEffectiveReleaseIso(m);
    const y = iso ? iso.slice(0, 4) : m.year;
    if (/^\d{4}$/.test(y)) {
      years.add(y);
    }
  }
  const currentYear = now.getUTCFullYear();
  years.add(String(currentYear));
  // Include recent cinema archive years + milestone classics for TMDB Discover queries
  for (let y = currentYear + 1; y >= Math.max(1980, currentYear - 35); y--) {
    years.add(String(y));
  }
  return Array.from(years).sort((a, b) => Number(b) - Number(a));
}

/**
 * Safely resolve the client's active IANA timezone with UTC fallback.
 */
export function getBrowserTimeZone(): string {
  try {
    if (typeof Intl !== 'undefined') {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    }
  } catch {
    // Fallback cleanly when Intl timezone lookup is unavailable
  }
  return 'UTC';
}

export type RevalidationReason = 'initial' | 'expired' | 'date_rollover' | null;

export interface AutoRevalidateCheckInput {
  fetchedAt: number | null;
  expiresAt?: number | null;
  nowMs: number;
  staleMs: number;
  timeZone?: string;
  region?: string;
  category: DiscoveryCategory;
  upcomingMovies?: Movie[];
}

export interface AutoRevalidateDecision {
  due: boolean;
  reason: RevalidationReason;
}

/**
 * Determine whether an open tab should automatically revalidate a movie feed
 * because of initial load, TTL/server expiration, or calendar/release-date rollover.
 */
export function shouldAutoRevalidateFeed(input: AutoRevalidateCheckInput): AutoRevalidateDecision {
  const {
    fetchedAt,
    expiresAt = null,
    nowMs,
    staleMs,
    timeZone = 'UTC',
    region = 'US',
    category,
    upcomingMovies = [],
  } = input;

  if (fetchedAt === null) {
    return { due: true, reason: 'initial' };
  }

  const fetchedDay = getTodayIsoInTimeZone(new Date(fetchedAt), timeZone);
  const currentDay = getTodayIsoInTimeZone(new Date(nowMs), timeZone);

  if (fetchedDay !== currentDay) {
    return { due: true, reason: 'date_rollover' };
  }

  if (
    category === 'upcoming' &&
    upcomingMovies.some((movie) => !isMovieUpcoming(movie, new Date(nowMs), timeZone, region))
  ) {
    return { due: true, reason: 'date_rollover' };
  }

  if (expiresAt !== null && nowMs >= expiresAt) {
    return { due: true, reason: 'expired' };
  }

  if (nowMs - fetchedAt >= staleMs) {
    return { due: true, reason: 'expired' };
  }

  return { due: false, reason: null };
}

export interface ReleaseTransitionInput {
  nowPlaying: Movie[];
  upcoming: Movie[];
  now?: Date;
  timeZone?: string;
  region?: string;
}

export interface ReleaseTransitionResult {
  nowPlaying: Movie[];
  upcoming: Movie[];
  transitionedIds: number[];
}

/**
 * Automatically promote movies from `upcoming` to `now_playing` as soon as their
 * effective regional release date reaches today in the active timezone.
 */
export function reconcileReleaseTransitions(
  input: ReleaseTransitionInput
): ReleaseTransitionResult {
  const { nowPlaying, upcoming, now = new Date(), timeZone = 'UTC', region = 'US' } = input;

  const promoted: Movie[] = [];
  const stillUpcoming: Movie[] = [];

  for (const movie of upcoming) {
    if (isMovieUpcoming(movie, now, timeZone, region)) {
      stillUpcoming.push(movie);
    } else {
      promoted.push(movie);
    }
  }

  if (promoted.length === 0) {
    return {
      nowPlaying,
      upcoming,
      transitionedIds: [],
    };
  }

  const updatedNowPlaying = classifyAndSortMovies([...promoted, ...nowPlaying], 'now_playing', {
    now,
    timeZone,
    region,
    newReleaseWindowDays: 270,
  });

  const updatedUpcoming = classifyAndSortMovies(stillUpcoming, 'upcoming', {
    now,
    timeZone,
    region,
  });

  return {
    nowPlaying: updatedNowPlaying,
    upcoming: updatedUpcoming,
    transitionedIds: promoted.map((m) => m.id),
  };
}
