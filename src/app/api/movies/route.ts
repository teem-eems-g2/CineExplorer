import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import {
  getLiveNowPlaying,
  getLiveTopRated,
  getLiveTrending,
  getLiveUpcoming,
  getTmdbApiKey,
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
  customKey?: string
): Promise<{ data: Movie[]; source: string }> {
  const hasTmdbKey = Boolean(getTmdbApiKey(customKey));

  if (hasTmdbKey) {
    let movies: Movie[] = [];
    if (category === 'now_playing') {
      movies = await getLiveNowPlaying(customKey, 1, region, timeZone);
    } else if (category === 'trending') {
      movies = await getLiveTrending(customKey, 'week');
    } else if (category === 'toprated') {
      movies = await getLiveTopRated(customKey, 1);
    } else {
      movies = await getLiveUpcoming(customKey, 1, region, timeZone);
    }

    if (movies.length > 0) {
      return { data: movies, source: 'tmdb_live' };
    }
    throw new Error('TMDB returned zero movies for category');
  }

  // Open live enrichment via OMDb + dynamic date-classified catalog
  if (category === 'now_playing' || category === 'upcoming') {
    const ttlSec = CATEGORY_REVALIDATE_SECONDS[category];
    const { movies: enriched, liveSynced } = await enrichMoviesFromOmdb(allMovies, ttlSec);
    const classified = classifyAndSortMovies(enriched, category, {
      now: new Date(),
      timeZone,
      region,
      newReleaseWindowDays: 365,
    });
    if (classified.length > 0) {
      return {
        data: classified,
        source: liveSynced ? 'omdb_synced' : 'curated_offline',
      };
    }
  }

  const curated = getCuratedCategoryMovies(category, {
    now: new Date(),
    timeZone,
    region,
  });
  return { data: curated, source: 'curated_offline' };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = normalizeCategory(searchParams.get('category'));
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const timeZone = searchParams.get('tz') || 'UTC';
  const forceRefresh = searchParams.get('refresh') === '1';
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;

  const ttlSeconds = CATEGORY_REVALIDATE_SECONDS[category];
  const cacheKey = `${category}::${region}::${timeZone}::${getKeyScope(customKey)}`;

  try {
    const result = await resolveWithResilientCache<Movie[]>({
      key: cacheKey,
      ttlMs: ttlSeconds * 1000,
      forceRefresh,
      fetcher: () => fetchCategoryFromProviders(category, region, timeZone, customKey),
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
        fetchedAt: new Date(result.fetchedAt).toISOString(),
        expiresAt: new Date(result.expiresAt).toISOString(),
        stale: result.stale,
        degraded: result.degraded,
        cacheState: result.cacheState,
        error: result.error,
        count: result.data.length,
        movies: result.data,
      },
      { headers }
    );
  } catch {
    const fallbackList = getCuratedCategoryMovies(category, {
      now: new Date(),
      timeZone,
      region,
    });

    return NextResponse.json(
      {
        source: 'curated_offline',
        tmdbConfigured: Boolean(getTmdbApiKey(customKey)),
        category,
        region,
        fetchedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        stale: true,
        degraded: true,
        cacheState: 'stale-fallback',
        count: fallbackList.length,
        movies: fallbackList,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
