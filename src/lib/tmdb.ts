import { type Movie, type CastMember } from '@/data/Movies';
import {
  addDaysToIso,
  classifyAndSortMovies,
  deduplicateMovies,
  formatIsoReleaseDate,
  getTodayIsoInTimeZone,
  mergeUniqueMovies,
  parseReleaseDateToIso,
} from '@/lib/movieCatalog';

export interface PaginatedMoviesResult {
  movies: Movie[];
  page: number;
  nextPage: number;
  totalPages: number;
  totalResults: number;
  hasMore: boolean;
}

export const TMDB_GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP_BASE = 'https://image.tmdb.org/t/p/original';

export function getTmdbApiKey(overrideKey?: string): string {
  if (overrideKey && overrideKey.trim()) return overrideKey.trim();
  return process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || '';
}

export function isTmdbConfigured(overrideKey?: string): boolean {
  return Boolean(getTmdbApiKey(overrideKey));
}

function extractRegionalReleases(raw: any): Record<string, string> | undefined {
  const results = raw?.release_dates?.results;
  if (!Array.isArray(results)) return undefined;

  const map: Record<string, string> = {};
  for (const countryEntry of results) {
    const code = countryEntry?.iso_3166_1;
    const dates = countryEntry?.release_dates;
    if (!code || !Array.isArray(dates) || dates.length === 0) continue;

    // Prefer Theatrical (3), Limited Theatrical (2), Digital (4), Premiere (1)
    const preferred =
      dates.find((d: any) => d.type === 3) ||
      dates.find((d: any) => d.type === 2) ||
      dates.find((d: any) => d.type === 4) ||
      dates[0];

    const iso = parseReleaseDateToIso(preferred?.release_date);
    if (iso) {
      map[code] = iso;
    }
  }
  return Object.keys(map).length > 0 ? map : undefined;
}

export function transformTmdbMovie(raw: any, region?: string): Movie {
  const genres: string[] = Array.isArray(raw.genres)
    ? raw.genres.map((g: any) => g.name)
    : Array.isArray(raw.genre_ids)
      ? raw.genre_ids.map((id: number) => TMDB_GENRES[id] || 'Cinema')
      : ['Cinema'];

  const poster = raw.poster_path ? `${TMDB_IMAGE_BASE}${raw.poster_path}` : '';

  const backdrop = raw.backdrop_path ? `${TMDB_BACKDROP_BASE}${raw.backdrop_path}` : undefined;

  const regionalReleases = extractRegionalReleases(raw);
  const regionalIso =
    region && region !== 'GLOBAL' && regionalReleases?.[region]
      ? regionalReleases[region]
      : undefined;

  const releaseDateIso = regionalIso || parseReleaseDateToIso(raw.release_date) || undefined;
  const year = releaseDateIso ? releaseDateIso.slice(0, 4) : 'TBA';

  const cast: CastMember[] = Array.isArray(raw.credits?.cast)
    ? raw.credits.cast
        .filter((c: any) => Boolean(c?.name))
        .slice(0, 10)
        .map((c: any) => ({
          name: c.name,
          role: c.character || '',
          photo: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : undefined,
        }))
    : [];

  const directors: string[] = Array.isArray(raw.credits?.crew)
    ? raw.credits.crew
        .filter((cr: any) => cr.job === 'Director' && cr.name)
        .map((cr: any) => cr.name as string)
    : [];
  const director = directors.length > 0 ? Array.from(new Set(directors)).join(', ') : '';

  let trailerYoutubeId: string | undefined = undefined;
  if (Array.isArray(raw.videos?.results)) {
    const trailer =
      raw.videos.results.find(
        (v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
      ) || raw.videos.results.find((v: any) => v.site === 'YouTube');
    if (trailer) {
      trailerYoutubeId = trailer.key;
    }
  }

  const runtimeMinutes = typeof raw.runtime === 'number' && raw.runtime > 0 ? raw.runtime : 0;
  const runtime =
    runtimeMinutes > 0 ? `${Math.floor(runtimeMinutes / 60)}h ${runtimeMinutes % 60}m` : '';

  const voteCount = typeof raw.vote_count === 'number' ? raw.vote_count : undefined;
  const popularity = typeof raw.popularity === 'number' ? raw.popularity : undefined;
  const rating =
    typeof raw.vote_average === 'number' && raw.vote_average > 0
      ? parseFloat(raw.vote_average.toFixed(1))
      : 0;

  return {
    id: raw.id,
    title: raw.title || raw.name || 'Untitled',
    year,
    rating,
    voteCount,
    popularity,
    genres: genres.length > 0 ? genres : ['Cinema'],
    poster,
    backdrop,
    synopsis: raw.overview || '',
    tagline: raw.tagline || undefined,
    runtime,
    releaseDate: formatIsoReleaseDate(releaseDateIso, 'long'),
    releaseDateIso,
    regionalReleases,
    region: region && region !== 'GLOBAL' ? region : undefined,
    director,
    cast,
    trailerYoutubeId,
    detailsHydrated: Boolean(raw.credits || runtimeMinutes > 0 || raw.videos),
  };
}

export async function fetchFromTmdb(
  endpoint: string,
  apiKey?: string,
  params: Record<string, string> = {},
  revalidateSeconds = 900
) {
  const key = getTmdbApiKey(apiKey);
  if (!key) {
    throw new Error('NO_KEY');
  }

  const queryParams = new URLSearchParams({
    api_key: key,
    language: 'en-US',
    ...params,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const fetchOptions: RequestInit & { next?: { revalidate?: number } } = {
      signal: controller.signal,
    };

    // Never cache per-user custom keys in Next.js shared Data Cache
    if (apiKey && apiKey.trim()) {
      fetchOptions.cache = 'no-store';
    } else {
      fetchOptions.next = { revalidate: revalidateSeconds };
    }

    const res = await fetch(`${TMDB_BASE_URL}${endpoint}?${queryParams.toString()}`, fetchOptions);

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      if (res.status === 429) {
        throw new Error('TMDB rate limit reached. Please wait a moment and try again.');
      }
      throw new Error(errorData.status_message || `TMDB API error ${res.status}`);
    }

    return res.json();
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch newly released / now playing movies from TMDB, filtered strictly to `<= today`.
 */
export async function getLiveNowPlaying(
  apiKey?: string,
  page = 1,
  region = 'US',
  timeZone = 'UTC'
): Promise<PaginatedMoviesResult> {
  const safePage = Math.max(1, Math.min(page, 500));
  const todayIso = getTodayIsoInTimeZone(new Date(), timeZone);
  const windowStartIso = addDaysToIso(todayIso, -180);

  const nowPlayingParams: Record<string, string> = { page: safePage.toString() };
  const useRegionalWindow = Boolean(region && region !== 'GLOBAL');
  const discoverParams: Record<string, string> = {
    page: safePage.toString(),
    sort_by: useRegionalWindow ? 'release_date.desc' : 'primary_release_date.desc',
    [useRegionalWindow ? 'release_date.lte' : 'primary_release_date.lte']: todayIso,
    [useRegionalWindow ? 'release_date.gte' : 'primary_release_date.gte']: windowStartIso,
    'vote_count.gte': '5',
    include_adult: 'false',
  };

  if (useRegionalWindow) {
    nowPlayingParams.region = region;
    discoverParams.region = region;
    discoverParams.with_release_type = '2|3';
  }

  const [nowPlayingRes, discoverRes] = await Promise.allSettled([
    fetchFromTmdb('/movie/now_playing', apiKey, nowPlayingParams, 900),
    fetchFromTmdb('/discover/movie', apiKey, discoverParams, 900),
  ]);

  const rawItems: any[] = [];
  let maxPages = 1;
  let maxResults = 0;

  if (nowPlayingRes.status === 'fulfilled' && Array.isArray(nowPlayingRes.value?.results)) {
    rawItems.push(...nowPlayingRes.value.results);
    maxPages = Math.max(maxPages, Number(nowPlayingRes.value.total_pages) || 1);
    maxResults = Math.max(maxResults, Number(nowPlayingRes.value.total_results) || 0);
  }
  if (discoverRes.status === 'fulfilled' && Array.isArray(discoverRes.value?.results)) {
    rawItems.push(...discoverRes.value.results);
    maxPages = Math.max(maxPages, Number(discoverRes.value.total_pages) || 1);
    maxResults = Math.max(maxResults, Number(discoverRes.value.total_results) || 0);
  }

  if (rawItems.length === 0) {
    if (nowPlayingRes.status === 'rejected') throw nowPlayingRes.reason;
    if (discoverRes.status === 'rejected') throw discoverRes.reason;
    return {
      movies: [],
      page: safePage,
      nextPage: safePage,
      totalPages: safePage,
      totalResults: 0,
      hasMore: false,
    };
  }

  const mapped = rawItems.map((item) => transformTmdbMovie(item, region));
  const movies = classifyAndSortMovies(mapped, 'now_playing', {
    now: new Date(),
    timeZone,
    region,
    newReleaseWindowDays: 180,
    enforceWindow: true,
    limit: 24,
  });

  const cappedPages = Math.min(maxPages, 500);
  return {
    movies,
    page: safePage,
    nextPage: safePage + 1,
    totalPages: cappedPages,
    totalResults: Math.max(maxResults, movies.length),
    hasMore: safePage < cappedPages,
  };
}

/**
 * Fetch trending movies from TMDB (day/week window) with page support.
 */
export async function getLiveTrending(
  apiKey?: string,
  timeWindow: 'day' | 'week' = 'week',
  page = 1
): Promise<PaginatedMoviesResult> {
  const safePage = Math.max(1, Math.min(page, 500));
  const data = await fetchFromTmdb(
    `/trending/movie/${timeWindow}`,
    apiKey,
    { page: safePage.toString() },
    1800
  );
  const mapped = (data.results || []).map((item: any) => transformTmdbMovie(item));
  const movies = classifyAndSortMovies(mapped, 'trending', {
    preserveProviderOrder: true,
    limit: 24,
  });
  const cappedPages = Math.min(Number(data.total_pages) || 1, 500);
  return {
    movies,
    page: safePage,
    nextPage: safePage + 1,
    totalPages: cappedPages,
    totalResults: Number(data.total_results) || movies.length,
    hasMore: safePage < cappedPages,
  };
}

/**
 * Fetch top rated movies from TMDB, automatically topping up when strict vote confidence
 * leaves an initial page short of 20 qualifying titles.
 */
export async function getLiveTopRated(apiKey?: string, page = 1): Promise<PaginatedMoviesResult> {
  let cursor = Math.max(1, Math.min(page, 500));
  const data = await fetchFromTmdb('/movie/top_rated', apiKey, { page: cursor.toString() }, 21600);
  const totalPages = Math.min(Number(data.total_pages) || 1, 500);
  const totalResults = Number(data.total_results) || 0;

  let qualified = classifyAndSortMovies(
    (data.results || []).map((item: any) => transformTmdbMovie(item)),
    'toprated',
    { minVoteCount: 1000, preserveProviderOrder: true, strictVoteFloor: true, limit: 24 }
  );

  // If high-confidence vote filtering yielded < 20 titles on this page, fold in the next TMDB page once
  if (qualified.length < 20 && cursor < totalPages) {
    cursor += 1;
    const nextData = await fetchFromTmdb(
      '/movie/top_rated',
      apiKey,
      { page: cursor.toString() },
      21600
    );
    const nextQualified = classifyAndSortMovies(
      (nextData.results || []).map((item: any) => transformTmdbMovie(item)),
      'toprated',
      { minVoteCount: 1000, preserveProviderOrder: true, strictVoteFloor: true, limit: 24 }
    );
    qualified = mergeUniqueMovies(qualified, nextQualified).slice(0, 24);
  }

  return {
    movies: qualified,
    page: cursor,
    nextPage: cursor + 1,
    totalPages,
    totalResults: Math.max(totalResults, qualified.length),
    hasMore: cursor < totalPages,
  };
}

/**
 * Fetch upcoming releases from TMDB strictly in the future (`> today`), ordered soonest first.
 */
export async function getLiveUpcoming(
  apiKey?: string,
  page = 1,
  region = 'US',
  timeZone = 'UTC'
): Promise<PaginatedMoviesResult> {
  const safePage = Math.max(1, Math.min(page, 500));
  const todayIso = getTodayIsoInTimeZone(new Date(), timeZone);
  const tomorrowIso = addDaysToIso(todayIso, 1);

  const upcomingParams: Record<string, string> = { page: safePage.toString() };
  const useRegionalWindow = Boolean(region && region !== 'GLOBAL');
  const discoverParams: Record<string, string> = {
    page: safePage.toString(),
    sort_by: useRegionalWindow ? 'release_date.asc' : 'primary_release_date.asc',
    [useRegionalWindow ? 'release_date.gte' : 'primary_release_date.gte']: tomorrowIso,
    include_adult: 'false',
  };

  if (useRegionalWindow) {
    upcomingParams.region = region;
    discoverParams.region = region;
    discoverParams.with_release_type = '2|3';
  }

  const [upcomingRes, discoverRes] = await Promise.allSettled([
    fetchFromTmdb('/movie/upcoming', apiKey, upcomingParams, 900),
    fetchFromTmdb('/discover/movie', apiKey, discoverParams, 900),
  ]);

  const rawItems: any[] = [];
  let maxPages = 1;
  let maxResults = 0;

  if (upcomingRes.status === 'fulfilled' && Array.isArray(upcomingRes.value?.results)) {
    rawItems.push(...upcomingRes.value.results);
    maxPages = Math.max(maxPages, Number(upcomingRes.value.total_pages) || 1);
    maxResults = Math.max(maxResults, Number(upcomingRes.value.total_results) || 0);
  }
  if (discoverRes.status === 'fulfilled' && Array.isArray(discoverRes.value?.results)) {
    rawItems.push(...discoverRes.value.results);
    maxPages = Math.max(maxPages, Number(discoverRes.value.total_pages) || 1);
    maxResults = Math.max(maxResults, Number(discoverRes.value.total_results) || 0);
  }

  if (rawItems.length === 0) {
    if (upcomingRes.status === 'rejected') throw upcomingRes.reason;
    if (discoverRes.status === 'rejected') throw discoverRes.reason;
    return {
      movies: [],
      page: safePage,
      nextPage: safePage,
      totalPages: safePage,
      totalResults: 0,
      hasMore: false,
    };
  }

  const mapped = rawItems.map((item) => transformTmdbMovie(item, region));
  const movies = classifyAndSortMovies(mapped, 'upcoming', {
    now: new Date(),
    timeZone,
    region,
    limit: 24,
  });

  const cappedPages = Math.min(maxPages, 500);
  return {
    movies,
    page: safePage,
    nextPage: safePage + 1,
    totalPages: cappedPages,
    totalResults: Math.max(maxResults, movies.length),
    hasMore: safePage < cappedPages,
  };
}

const GENRE_NAME_TO_ID: Record<string, string> = Object.fromEntries(
  Object.entries(TMDB_GENRES).map(([id, name]) => [name.toLowerCase(), id])
);

export interface DiscoverQueryOptions {
  genre?: string;
  year?: string;
  sort?: 'Popular' | 'Top Rated' | 'Latest';
  page?: number;
  region?: string;
  timeZone?: string;
  apiKey?: string;
}

/**
 * Query TMDB's wider catalog using `/discover/movie` with genre, release year, sort, region & pagination.
 */
export async function getLiveDiscoverMovies(
  options: DiscoverQueryOptions = {}
): Promise<PaginatedMoviesResult> {
  const {
    genre = 'All',
    year = '',
    sort = 'Popular',
    page = 1,
    region = 'US',
    timeZone = 'UTC',
    apiKey,
  } = options;

  const safePage = Math.max(1, Math.min(page, 500));
  const todayIso = getTodayIsoInTimeZone(new Date(), timeZone);
  const useRegional = Boolean(region && region !== 'GLOBAL');

  let tmdbSort = 'popularity.desc';
  if (sort === 'Top Rated') tmdbSort = 'vote_average.desc';
  else if (sort === 'Latest')
    tmdbSort = useRegional ? 'release_date.desc' : 'primary_release_date.desc';

  const params: Record<string, string> = {
    page: safePage.toString(),
    sort_by: tmdbSort,
    include_adult: 'false',
    'vote_count.gte': sort === 'Top Rated' ? '500' : sort === 'Latest' ? '15' : '50',
  };

  if (genre && genre !== 'All') {
    const genreId = GENRE_NAME_TO_ID[genre.trim().toLowerCase()];
    if (genreId) params.with_genres = genreId;
  }

  if (useRegional) {
    params.region = region;
  }

  if (year && /^\d{4}$/.test(year)) {
    if (useRegional) {
      params['release_date.gte'] = `${year}-01-01`;
      params['release_date.lte'] = `${year}-12-31`;
    } else {
      params.primary_release_year = year;
    }
  } else if (sort === 'Latest') {
    params[useRegional ? 'release_date.lte' : 'primary_release_date.lte'] = todayIso;
  }

  const data = await fetchFromTmdb('/discover/movie', apiKey, params, 1800);
  const mapped: Movie[] = (data.results || [])
    .filter((item: any) => Boolean(item?.poster_path))
    .map((item: any) => transformTmdbMovie(item, region));

  const movies = deduplicateMovies(mapped);
  const cappedPages = Math.min(Number(data.total_pages) || 1, 500);
  return {
    movies,
    page: safePage,
    nextPage: safePage + 1,
    totalPages: cappedPages,
    totalResults: Number(data.total_results) || movies.length,
    hasMore: safePage < cappedPages,
  };
}

/**
 * Search movies live on TMDB with pagination metadata
 */
export async function searchLiveMovies(
  query: string,
  apiKey?: string,
  region?: string,
  page = 1
): Promise<PaginatedMoviesResult> {
  const safePage = Math.max(1, Math.min(page, 500));
  const params: Record<string, string> = {
    query,
    page: safePage.toString(),
    include_adult: 'false',
  };
  if (region && region !== 'GLOBAL') {
    params.region = region;
  }
  const data = await fetchFromTmdb('/search/movie', apiKey, params, 900);
  const movies = deduplicateMovies(
    (data.results || []).map((item: any) => transformTmdbMovie(item, region))
  );
  const cappedPages = Math.min(Number(data.total_pages) || 1, 500);
  return {
    movies,
    page: safePage,
    nextPage: safePage + 1,
    totalPages: cappedPages,
    totalResults: Number(data.total_results) || movies.length,
    hasMore: safePage < cappedPages,
  };
}

/**
 * Fetch full movie details with cast, trailer video, regional release dates, and recommendations
 */
export async function getLiveMovieDetails(
  id: number | string,
  apiKey?: string,
  region?: string
): Promise<Movie | null> {
  try {
    const data = await fetchFromTmdb(
      `/movie/${id}`,
      apiKey,
      {
        append_to_response: 'credits,videos,similar,release_dates',
      },
      21600
    );
    return transformTmdbMovie(data, region);
  } catch {
    return null;
  }
}

export async function getLiveMovieBundle(
  id: number | string,
  apiKey?: string,
  region?: string
): Promise<{ movie: Movie; similar: Movie[] } | null> {
  try {
    const data = await fetchFromTmdb(
      `/movie/${id}`,
      apiKey,
      {
        append_to_response: 'credits,videos,similar,release_dates',
      },
      21600
    );
    const movie = transformTmdbMovie(data, region);
    const similar = Array.isArray(data?.similar?.results)
      ? data.similar.results
          .filter((item: any) => Boolean(item?.poster_path))
          .slice(0, 6)
          .map((item: any) => transformTmdbMovie(item, region))
      : [];
    return { movie, similar };
  } catch {
    return null;
  }
}
