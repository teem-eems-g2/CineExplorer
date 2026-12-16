import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { getLiveDiscoverMovies, getTmdbApiKey, type PaginatedMoviesResult } from '@/lib/tmdb';
import { allMovies } from '@/data/Movies';
import { resolveWithResilientCache } from '@/lib/movieCache';
import { resolveEffectiveReleaseIso } from '@/lib/movieCatalog';

const DISCOVER_TTL_SECONDS = 1800; // 30 minutes

function getKeyScope(customKey?: string): string {
  if (!customKey || !customKey.trim()) return 'server';
  return createHash('sha256').update(customKey.trim()).digest('hex').slice(0, 12);
}

function normalizeSort(raw: string | null): 'Popular' | 'Top Rated' | 'Latest' {
  if (raw === 'Top Rated' || raw === 'Latest') return raw;
  return 'Popular';
}

function filterFallbackCatalog(
  genre: string,
  year: string,
  sort: 'Popular' | 'Top Rated' | 'Latest',
  region: string
) {
  let list = allMovies.filter((m) => {
    if (genre !== 'All' && !m.genres.includes(genre)) return false;
    const iso = resolveEffectiveReleaseIso(m, region);
    const releaseYear = iso ? iso.slice(0, 4) : m.year;
    if (year && releaseYear !== year) return false;
    return true;
  });

  if (sort === 'Popular') {
    list = [...list].sort(
      (a, b) => (b.popularity ?? 0) - (a.popularity ?? 0) || b.rating - a.rating
    );
  } else if (sort === 'Top Rated') {
    list = [...list].sort((a, b) => b.rating - a.rating || (b.voteCount ?? 0) - (a.voteCount ?? 0));
  } else {
    list = [...list].sort((a, b) => {
      const isoA = resolveEffectiveReleaseIso(a, region) || `${a.year}-01-01`;
      const isoB = resolveEffectiveReleaseIso(b, region) || `${b.year}-01-01`;
      return isoB.localeCompare(isoA);
    });
  }

  return list;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const genre = (searchParams.get('genre') || 'All').trim();
  const year = (searchParams.get('year') || '').trim();
  const sort = normalizeSort(searchParams.get('sort'));
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const timeZone = searchParams.get('tz') || 'UTC';
  const page = Math.max(1, Math.min(parseInt(searchParams.get('page') || '1', 10) || 1, 500));
  const forceRefresh = searchParams.get('refresh') === '1';
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;
  const tmdbConfigured = Boolean(getTmdbApiKey(customKey));

  const cacheKey = `discover::${genre}::${year}::${sort}::${region}::${timeZone}::p${page}::${getKeyScope(customKey)}`;

  try {
    const result = await resolveWithResilientCache<PaginatedMoviesResult>({
      key: cacheKey,
      ttlMs: DISCOVER_TTL_SECONDS * 1000,
      forceRefresh,
      fetcher: async () => {
        if (tmdbConfigured) {
          const paged = await getLiveDiscoverMovies({
            genre,
            year,
            sort,
            page,
            region,
            timeZone,
            apiKey: customKey,
          });
          return { data: paged, source: 'tmdb_live' };
        }

        if (page > 1) {
          return {
            data: {
              movies: [],
              page,
              nextPage: page,
              totalPages: 1,
              totalResults: 0,
              hasMore: false,
            },
            source: 'curated_offline',
          };
        }

        const local = filterFallbackCatalog(genre, year, sort, region);
        return {
          data: {
            movies: local,
            page: 1,
            nextPage: 2,
            totalPages: 1,
            totalResults: local.length,
            hasMore: false,
          },
          source: 'curated_offline',
        };
      },
      isValid: (payload) => Boolean(payload),
    });

    const isPublic = !customKey && !forceRefresh && !result.degraded;
    return NextResponse.json(
      {
        source: result.source,
        tmdbConfigured,
        genre,
        year,
        sort,
        region,
        page: result.data.page,
        nextPage: result.data.nextPage,
        totalPages: result.data.totalPages,
        totalResults: result.data.totalResults,
        hasMore: result.data.hasMore,
        stale: result.stale,
        degraded: result.degraded,
        cacheState: result.cacheState,
        error: result.error,
        count: result.data.movies.length,
        movies: result.data.movies,
      },
      {
        headers: isPublic
          ? {
              'Cache-Control': `public, s-maxage=${DISCOVER_TTL_SECONDS}, stale-while-revalidate=${DISCOVER_TTL_SECONDS * 2}`,
            }
          : { 'Cache-Control': 'private, no-store' },
      }
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unable to discover titles cleanly.';
    const fallback = page === 1 ? filterFallbackCatalog(genre, year, sort, region) : [];
    return NextResponse.json(
      {
        source: 'curated_offline',
        tmdbConfigured,
        genre,
        year,
        sort,
        region,
        page,
        nextPage: page,
        totalPages: page,
        totalResults: fallback.length,
        hasMore: false,
        stale: true,
        degraded: true,
        error: errorMessage,
        count: fallback.length,
        movies: fallback,
      },
      { status: page > 1 ? 503 : 200, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
