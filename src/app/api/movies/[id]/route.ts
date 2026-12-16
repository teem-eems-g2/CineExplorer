import { NextRequest, NextResponse } from 'next/server';
import { getLiveMovieDetails, getTmdbApiKey } from '@/lib/tmdb';
import { getOmdbMovieDetails } from '@/lib/omdb';
import { getMovieById } from '@/data/Movies';

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const requestedTitle = (searchParams.get('title') || '').trim().toLowerCase();
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;
  const tmdbConfigured = Boolean(getTmdbApiKey(customKey));

  const localMovie = getMovieById(id);
  const isInternalCuratedId =
    Boolean(localMovie) &&
    !/^tt/i.test(id) &&
    (!requestedTitle || localMovie?.title.toLowerCase() === requestedTitle);

  // If this matches a local curated ID cleanly and we aren't explicitly hydrating a distinct live ID
  if (isInternalCuratedId && localMovie && (!tmdbConfigured || Number(id) < 400)) {
    return NextResponse.json(
      {
        source: 'curated_offline',
        tmdbConfigured,
        movie: localMovie,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } }
    );
  }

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

  // 2. Try OMDb details ONLY for IMDb-formatted IDs (`tt...` or >= 10000), never for synthetic local IDs like 101
  if (/^tt/i.test(id) || (/^\d+$/.test(id) && Number(id) >= 10000)) {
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
  }

  // 3. Emergency curated fallback
  if (localMovie) {
    return NextResponse.json(
      {
        source: 'curated_offline',
        tmdbConfigured,
        degraded: true,
        movie: localMovie,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  return NextResponse.json(
    { source: 'not_found', tmdbConfigured, movie: null },
    { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
  );
}
