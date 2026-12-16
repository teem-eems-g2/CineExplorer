import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import {
  getLiveNowPlaying,
  getLiveTopRated,
  getLiveTrending,
  getLiveUpcoming,
  getTmdbApiKey,
  type PaginatedMoviesResult,
} from '@/lib/tmdb';
import { enrichMoviesFromOmdb } from '@/lib/omdb';
import { allMovies, getCuratedCategoryMovies, type Movie } from '@/data/Movies';
import { classifyAndSortMovies, type DiscoveryCategory } from '@/lib/movieCatalog';
import { CATEGORY_REVALIDATE_SECONDS, resolveWithResilientCache } from '@/lib/movieCache';

const VALID_CATEGORIES = new Set<DiscoveryCategory>([
  'now_playing',
  'trending',
  'toprated',
  'upcoming',
]);

function normalizeCategory(raw: string | null): DiscoveryCategory {
  if (raw === 'top_rated' || raw === 'toprated') return 'toprated';
  if (raw && VALID_CATEGORIES.has(raw as DiscoveryCategory)) {
    return raw as DiscoveryCategory;
  }
  return 'now_playing';
}

function getKeyScope(customKey?: string): string {
  if (!customKey || !customKey.trim()) return 'server';
  return createHash('sha256').update(customKey.trim()).digest('hex').slice(0, 12);
}

async function fetchCategoryFromProviders(
  category: DiscoveryCategory,
  region: string,
  timeZone: string,
  page: number,
  customKey?: string
): Promise<{ data: PaginatedMoviesResult; source: string }> {
  const hasTmdbKey = Boolean(getTmdbApiKey(customKey));

  if (hasTmdbKey) {
    let result: PaginatedMoviesResult;
    if (category === 'now_playing') {
      result = await getLiveNowPlaying(customKey, page, region, timeZone);
    } else if (category === 'trending') {
      result = await getLiveTrending(customKey, 'week', page);
    } else if (category === 'toprated') {
      result = await getLiveTopRated(customKey, page);
    } else {
      result = await getLiveUpcoming(customKey, page, region, timeZone);
    }

    if (result.movies.length > 0) {
      return { data: result, source: 'tmdb_live' };
    }
    if (page > 1) {
      return {
        data: {
          movies: [],
          page,
          nextPage: page,
          totalPages: page,
          totalResults: 0,
          hasMore: false,
        },
        source: 'tmdb_live',
      };
    }
    throw new Error('TMDB returned zero movies for category');
  }

  if (page > 1) {
    return {
      data: { movies: [], page, nextPage: page, totalPages: 1, totalResults: 0, hasMore: false },
      source: 'curated_offline',
    };
  }

  if (category === 'now_playing' || category === 'upcoming') {
    const ttlSec = CATEGORY_REVALIDATE_SECONDS[category];
    const { movies: enriched, liveSynced } = await enrichMoviesFromOmdb(allMovies, ttlSec);
    const classified = classifyAndSortMovies(enriched, category, {
      now: new Date(),
      timeZone,
      region,
      newReleaseWindowDays: 365,
      limit: 24,
    });
    if (classified.length > 0) {
      return {
        data: {
          movies: classified,
          page: 1,
          nextPage: 2,
          totalPages: 1,
          totalResults: classified.length,
          hasMore: false,
        },
        source: liveSynced ? 'omdb_synced' : 'curated_offline',
      };
    }
  }

  const curated = getCuratedCategoryMovies(category, {
    now: new Date(),
    timeZone,
    region,
    limit: 24,
  });
  return {
    data: {
      movies: curated,
      page: 1,
      nextPage: 2,
      totalPages: 1,
      totalResults: curated.length,
      hasMore: false,
    },
    source: 'curated_offline',
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = normalizeCategory(searchParams.get('category'));
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const timeZone = searchParams.get('tz') || 'UTC';
  const page = Math.max(1, Math.min(parseInt(searchParams.get('page') || '1', 10) || 1, 500));
  const forceRefresh = searchParams.get('refresh') === '1';
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;

  const ttlSeconds = CATEGORY_REVALIDATE_SECONDS[category];
  const cacheKey = `${category}::${region}::${timeZone}::p${page}::${getKeyScope(customKey)}`;

  try {
    const result = await resolveWithResilientCache<PaginatedMoviesResult>({
      key: cacheKey,
      ttlMs: ttlSeconds * 1000,
      forceRefresh,
      fetcher: () => fetchCategoryFromProviders(category, region, timeZone, page, customKey),
      isValid: (payload) => Boolean(payload && (page > 1 || payload.movies.length > 0)),
    });

    const isPublicCacheable = !customKey && !forceRefresh && !result.degraded;
    const headers: Record<string, string> = {
      'Cache-Control': isPublicCacheable
        ? `public, s-maxage=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 2}`
        : 'private, no-store',
    };

    return NextResponse.json(
      {
        source: result.source,
        tmdbConfigured: Boolean(getTmdbApiKey(customKey)),
        category,
        region,
        page: result.data.page,
        nextPage: result.data.nextPage,
        totalPages: result.data.totalPages,
        totalResults: result.data.totalResults,
        hasMore: result.data.hasMore,
        fetchedAt: new Date(result.fetchedAt).toISOString(),
        expiresAt: new Date(result.expiresAt).toISOString(),
        stale: result.stale,
        degraded: result.degraded,
        cacheState: result.cacheState,
        error: result.error,
        count: result.data.movies.length,
        movies: result.data.movies,
      },
      { headers }
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unable to reach movie provider.';
    const fallbackList: Movie[] =
      page === 1
        ? getCuratedCategoryMovies(category, {
            now: new Date(),
            timeZone,
            region,
            limit: 24,
          })
        : [];

    const status = page > 1 ? 503 : 200;
    return NextResponse.json(
      {
        source: 'curated_offline',
        tmdbConfigured: Boolean(getTmdbApiKey(customKey)),
        category,
        region,
        page,
        nextPage: page,
        totalPages: page,
        totalResults: fallbackList.length,
        hasMore: false,
        fetchedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        stale: true,
        degraded: true,
        cacheState: 'stale-fallback',
        error: errorMessage,
        count: fallbackList.length,
        movies: fallbackList,
      },
      { status, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
