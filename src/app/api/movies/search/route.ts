import { NextRequest, NextResponse } from 'next/server';
import { getTmdbApiKey, searchLiveMovies } from '@/lib/tmdb';
import { searchMovies } from '@/data/Movies';
import { searchOmdb } from '@/lib/omdb';
import { deduplicateMovies } from '@/lib/movieCatalog';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim();
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const page = Math.max(1, Math.min(parseInt(searchParams.get('page') || '1', 10) || 1, 500));
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;

  if (!query) {
    return NextResponse.json({
      source: 'none',
      tmdbConfigured: Boolean(getTmdbApiKey(customKey)),
      page: 1,
      totalPages: 1,
      totalResults: 0,
      hasMore: false,
      count: 0,
      movies: [],
    });
  }

  const tmdbConfigured = Boolean(getTmdbApiKey(customKey));

  // 1. Primary live provider: TMDB paginated search
  if (tmdbConfigured) {
    try {
      const paged = await searchLiveMovies(query, customKey, region, page);
      if (paged.movies.length > 0 || page > 1) {
        return NextResponse.json(
          {
            source: 'tmdb_live',
            tmdbConfigured: true,
            query,
            page: paged.page,
            totalPages: paged.totalPages,
            totalResults: paged.totalResults,
            hasMore: paged.hasMore,
            count: paged.movies.length,
            movies: paged.movies,
          },
          {
            headers: customKey
              ? { 'Cache-Control': 'private, no-store' }
              : { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800' },
          }
        );
      }
    } catch {
      if (page > 1) {
        return NextResponse.json(
          {
            source: 'tmdb_live',
            tmdbConfigured: true,
            query,
            page,
            totalPages: page,
            totalResults: 0,
            hasMore: false,
            error: 'Search temporarily unavailable. Please try again.',
            count: 0,
            movies: [],
          },
          { status: 503, headers: { 'Cache-Control': 'private, no-store' } }
        );
      }
    }
  }

  // 2. Secondary live provider: OMDb global film search (page 1 fallback)
  if (page === 1) {
    try {
      const omdbResults = deduplicateMovies(await searchOmdb(query));
      if (omdbResults.length > 0) {
        return NextResponse.json(
          {
            source: 'omdb_global',
            tmdbConfigured,
            query,
            page: 1,
            totalPages: 1,
            totalResults: omdbResults.length,
            hasMore: false,
            count: omdbResults.length,
            movies: omdbResults,
          },
          {
            headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800' },
          }
        );
      }
    } catch {
      // Fall through to emergency local catalog
    }
  }

  // 3. Emergency offline fallback only
  const fallbackResults = page === 1 ? searchMovies(query) : [];
  return NextResponse.json(
    {
      source: 'curated_offline',
      tmdbConfigured,
      query,
      page,
      totalPages: 1,
      totalResults: fallbackResults.length,
      hasMore: false,
      degraded: true,
      count: fallbackResults.length,
      movies: fallbackResults,
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
