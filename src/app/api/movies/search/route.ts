import { NextRequest, NextResponse } from 'next/server';
import { getTmdbApiKey, searchLiveMovies } from '@/lib/tmdb';
import { searchMovies } from '@/data/Movies';
import { searchOmdb } from '@/lib/omdb';
import { deduplicateMovies } from '@/lib/movieCatalog';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim();
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;

  if (!query) {
    return NextResponse.json({
      source: 'none',
      tmdbConfigured: Boolean(getTmdbApiKey(customKey)),
      count: 0,
      movies: [],
    });
  }

  const tmdbConfigured = Boolean(getTmdbApiKey(customKey));

  // 1. Primary live provider: TMDB global search
  if (tmdbConfigured) {
    try {
      const tmdbResults = deduplicateMovies(await searchLiveMovies(query, customKey, region));
      if (tmdbResults.length > 0) {
        return NextResponse.json(
          {
            source: 'tmdb_live',
            tmdbConfigured: true,
            query,
            count: tmdbResults.length,
            movies: tmdbResults,
          },
          {
            headers: customKey
              ? { 'Cache-Control': 'private, no-store' }
              : { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800' },
          }
        );
      }
    } catch {
      // Fall through to OMDb when TMDB errors or returns nothing
    }
  }

  // 2. Secondary live provider: OMDb global film search
  try {
    const omdbResults = deduplicateMovies(await searchOmdb(query));
    if (omdbResults.length > 0) {
      return NextResponse.json(
        {
          source: 'omdb_global',
          tmdbConfigured,
          query,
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

  // 3. Emergency offline fallback only
  const fallbackResults = searchMovies(query);
  return NextResponse.json(
    {
      source: 'curated_offline',
      tmdbConfigured,
      query,
      degraded: true,
      count: fallbackResults.length,
      movies: fallbackResults,
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
