import { NextRequest, NextResponse } from 'next/server';
import { getLiveNowPlaying, getLiveTopRated, getLiveTrending, getLiveUpcoming } from '@/lib/tmdb';
import { enrichMoviesFromOmdb } from '@/lib/omdb';
import { allMovies, getCuratedCategoryMovies } from '@/data/Movies';
import { classifyAndSortMovies, type DiscoveryCategory } from '@/lib/movieCatalog';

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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = normalizeCategory(searchParams.get('category'));
  const region = (searchParams.get('region') || 'US').toUpperCase();
  const timeZone = searchParams.get('tz') || 'UTC';
  const customKey = request.headers.get('x-tmdb-key') || searchParams.get('key') || undefined;

  // 1. Primary live provider: TMDB (when key configured on server or supplied by client)
  try {
    let movies = [];
    if (category === 'now_playing') {
      movies = await getLiveNowPlaying(customKey, 1, region, timeZone);
    } else if (category === 'trending') {
      movies = await getLiveTrending(customKey, 'week');
    } else if (category === 'toprated') {
      movies = await getLiveTopRated(customKey, 1);
    } else {
      movies = await getLiveUpcoming(customKey, 1, region, timeZone);
    }

    if (movies && movies.length > 0) {
      return NextResponse.json({
        source: 'tmdb_live',
        category,
        region,
        fetchedAt: new Date().toISOString(),
        count: movies.length,
        movies,
      });
    }
  } catch {
    // TMDB key missing, rate-limited, or temporary network failure — fall through gracefully
  }

  // 2. Open live enrichment via OMDb + dynamic date-classified catalog
  if (category === 'now_playing' || category === 'upcoming') {
    try {
      const { movies: enriched, liveSynced } = await enrichMoviesFromOmdb(allMovies, 900);
      const classified = classifyAndSortMovies(enriched, category, {
        now: new Date(),
        timeZone,
        region,
        newReleaseWindowDays: 365,
      });
      if (classified.length > 0) {
        return NextResponse.json({
          source: liveSynced ? 'omdb_synced' : 'curated_offline',
          category,
          region,
          fetchedAt: new Date().toISOString(),
          count: classified.length,
          movies: classified,
        });
      }
    } catch {
      // Fallback to pure dynamic curated classification
    }
  }

  const fallbackList = getCuratedCategoryMovies(category, {
    now: new Date(),
    timeZone,
    region,
  });

  return NextResponse.json({
    source: 'curated_offline',
    category,
    region,
    fetchedAt: new Date().toISOString(),
    count: fallbackList.length,
    movies: fallbackList,
  });
}
