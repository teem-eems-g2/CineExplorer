import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { getLiveMovieDetails, getTmdbApiKey } from '@/lib/tmdb';
import { getOmdbMovieDetails } from '@/lib/omdb';
import { getMovieById, type Movie } from '@/data/Movies';
import { resolveWithResilientCache } from '@/lib/movieCache';

const DETAIL_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function getKeyScope(customKey?: string): string {
  if (!customKey || !customKey.trim()) return 'server';
  return createHash('sha256').update(customKey.trim()).digest('hex').slice(0, 12);
}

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

  const cacheKey = `detail::${id}::${region}::${getKeyScope(customKey)}`;

  try {
    const result = await resolveWithResilientCache<Movie>({
      key: cacheKey,
      ttlMs: DETAIL_TTL_MS,
      fetcher: async () => {
        if (tmdbConfigured) {
          const liveMovie = await getLiveMovieDetails(id, customKey, region);
          if (liveMovie) {
            return { data: liveMovie, source: 'tmdb_live' };
          }
        }

        if (/^tt/i.test(id) || (/^\d+$/.test(id) && Number(id) >= 10000)) {
          const omdbMovie = await getOmdbMovieDetails(id);
          if (omdbMovie) {
            return { data: omdbMovie, source: 'omdb_global' };
          }
        }

        if (localMovie) {
          return { data: localMovie, source: 'curated_offline' };
        }

        throw new Error('MOVIE_NOT_FOUND');
      },
      isValid: (m) => Boolean(m && m.title),
    });

    const isPublic = !customKey && result.source !== 'curated_offline' && !result.degraded;
    return NextResponse.json(
      {
        source: result.source,
        tmdbConfigured,
        cacheState: result.cacheState,
        movie: result.data,
      },
      {
        headers: isPublic
          ? { 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=43200' }
          : { 'Cache-Control': 'private, no-store' },
      }
    );
  } catch {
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
}
