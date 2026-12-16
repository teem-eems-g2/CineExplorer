import { NextRequest, NextResponse } from 'next/server';
import { getLiveMovieDetails, getTmdbApiKey } from '@/lib/tmdb';
import { getOmdbMovieDetails } from '@/lib/omdb';
import { getMovieById } from '@/data/Movies';

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;
  const tmdbConfigured = Boolean(getTmdbApiKey(customKey));

  // 1. Prefer live TMDB full film details when configured
  if (tmdbConfigured) {
    const liveMovie = await getLiveMovieDetails(id, customKey, region);
    if (liveMovie) {
      return NextResponse.json(
        {
          source: 'tmdb_live',
          tmdbConfigured: true,
          movie: liveMovie,
        },
        {
          headers: customKey
            ? { 'Cache-Control': 'private, no-store' }
            : { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' },
        }
      );
    }
  }

  // 2. Try OMDb details when matching IMDb numeric id or title lookup exists
  const omdbMovie = await getOmdbMovieDetails(id);
  if (omdbMovie) {
    return NextResponse.json(
      {
        source: 'omdb_global',
        tmdbConfigured,
        movie: omdbMovie,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } }
    );
  }

  // 3. Emergency curated fallback
  const fallbackMovie = getMovieById(id);
  if (fallbackMovie) {
    return NextResponse.json(
      {
        source: 'curated_offline',
        tmdbConfigured,
        degraded: true,
        movie: fallbackMovie,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  return NextResponse.json(
    { source: 'not_found', tmdbConfigured, movie: null },
    { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
  );
}
