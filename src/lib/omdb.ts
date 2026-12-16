import { type Movie, type CastMember } from '@/data/Movies';
import { formatIsoReleaseDate, parseReleaseDateToIso } from '@/lib/movieCatalog';

const OMDB_API_KEY = process.env.OMDB_API_KEY || 'trilogy';
const OMDB_BASE_URL = 'https://www.omdbapi.com/';

function parseOmdbVotes(raw?: string): number | undefined {
  if (!raw || raw === 'N/A') return undefined;
  const cleaned = Number(raw.replace(/,/g, '').trim());
  return Number.isFinite(cleaned) && cleaned > 0 ? cleaned : undefined;
}

export async function searchOmdb(query: string): Promise<Movie[]> {
  const q = query.trim();
  if (!q) return [];

  try {
    const searchUrl = `${OMDB_BASE_URL}?s=${encodeURIComponent(q)}&apikey=${OMDB_API_KEY}`;
    const res = await fetch(searchUrl, { next: { revalidate: 3600 } });
    if (!res.ok) return [];

    const data = await res.json();
    if (data.Response === 'True' && Array.isArray(data.Search)) {
      const movies: Movie[] = data.Search.map((item: any, idx: number) => {
        const numId = parseInt(item.imdbID.replace(/\D/g, ''), 10) || 800000 + idx;
        const poster =
          item.Poster && item.Poster !== 'N/A'
            ? item.Poster
            : 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80';

        return {
          id: numId,
          title: item.Title,
          year: item.Year,
          rating: 0,
          genres: [item.Type === 'series' ? 'TV Series' : 'Cinema', 'Drama'],
          poster,
          backdrop: poster,
          synopsis: `Experience "${item.Title}" (${item.Year}). Watch official trailers, ratings, and cast details on CineExplorer.`,
          runtime: 'Feature Film',
          releaseDate: item.Year,
          director: 'Feature Film',
          cast: [
            {
              name: 'Leading Cast',
              role: 'Protagonist',
              photo:
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
            },
          ],
        };
      });

      if (movies.length > 0 && movies[0].id) {
        try {
          const detailRes = await fetch(
            `${OMDB_BASE_URL}?i=tt${movies[0].id.toString().padStart(7, '0')}&apikey=${OMDB_API_KEY}`,
            { next: { revalidate: 3600 } }
          );
          if (detailRes.ok) {
            const detailData = await detailRes.json();
            if (detailData.Response === 'True') {
              if (detailData.Plot && detailData.Plot !== 'N/A')
                movies[0].synopsis = detailData.Plot;
              if (detailData.Director && detailData.Director !== 'N/A')
                movies[0].director = detailData.Director;
              if (detailData.Runtime && detailData.Runtime !== 'N/A')
                movies[0].runtime = detailData.Runtime;
              if (detailData.imdbRating && detailData.imdbRating !== 'N/A')
                movies[0].rating = parseFloat(detailData.imdbRating);
              const votes = parseOmdbVotes(detailData.imdbVotes);
              if (votes !== undefined) movies[0].voteCount = votes;
              const iso = parseReleaseDateToIso(detailData.Released);
              if (iso) {
                movies[0].releaseDateIso = iso;
                movies[0].releaseDate = formatIsoReleaseDate(iso, 'long');
              }
              if (detailData.Genre && detailData.Genre !== 'N/A') {
                movies[0].genres = detailData.Genre.split(', ').map((g: string) => g.trim());
              }
              if (detailData.Actors && detailData.Actors !== 'N/A') {
                movies[0].cast = detailData.Actors.split(', ').map((name: string) => ({
                  name: name.trim(),
                  role: 'Actor',
                  photo:
                    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
                }));
              }
            }
          }
        } catch {
          // Ignore enrichment failure and keep base search result
        }
      }

      return movies;
    }
  } catch (err) {
    console.error('OMDB search failed:', err);
  }

  return [];
}

export async function getOmdbMovieDetails(idOrImdb: string | number): Promise<Movie | null> {
  try {
    const raw = idOrImdb.toString();
    const imdbId = raw.startsWith('tt') ? raw : `tt${raw.padStart(7, '0')}`;
    const url = `${OMDB_BASE_URL}?i=${imdbId}&apikey=${OMDB_API_KEY}`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;

    const data = await res.json();
    if (data.Response === 'True') {
      const numId = parseInt(data.imdbID.replace(/\D/g, ''), 10) || 888888;
      const poster =
        data.Poster && data.Poster !== 'N/A'
          ? data.Poster
          : 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80';
      const genres =
        data.Genre && data.Genre !== 'N/A'
          ? data.Genre.split(', ').map((g: string) => g.trim())
          : ['Cinema'];
      const cast: CastMember[] =
        data.Actors && data.Actors !== 'N/A'
          ? data.Actors.split(', ').map((name: string) => ({
              name: name.trim(),
              role: 'Cast',
              photo:
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
            }))
          : [
              {
                name: 'Ensemble Cast',
                role: 'Lead',
                photo:
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
              },
            ];

      const iso = parseReleaseDateToIso(data.Released);

      return {
        id: numId,
        title: data.Title,
        year: iso ? iso.slice(0, 4) : data.Year,
        rating: data.imdbRating && data.imdbRating !== 'N/A' ? parseFloat(data.imdbRating) : 0,
        voteCount: parseOmdbVotes(data.imdbVotes),
        genres,
        poster,
        backdrop: poster,
        synopsis:
          data.Plot && data.Plot !== 'N/A' ? data.Plot : 'No synopsis available for this title.',
        tagline: data.Awards && data.Awards !== 'N/A' ? data.Awards : undefined,
        runtime: data.Runtime && data.Runtime !== 'N/A' ? data.Runtime : 'Feature Film',
        releaseDate: iso
          ? formatIsoReleaseDate(iso, 'long')
          : data.Released && data.Released !== 'N/A'
            ? data.Released
            : data.Year,
        releaseDateIso: iso || undefined,
        director: data.Director && data.Director !== 'N/A' ? data.Director : 'Feature Film',
        cast,
      };
    }
  } catch (err) {
    console.error('OMDB detail failed:', err);
  }

  return null;
}

/**
 * Refresh recent/upcoming spotlight titles directly from OMDb when TMDB is unavailable.
 * Updates release dates (including postponed films), ratings, and vote counts cleanly.
 */
export async function enrichMoviesFromOmdb(
  movies: Movie[],
  revalidateSeconds = 900
): Promise<{ movies: Movie[]; liveSynced: boolean }> {
  if (!OMDB_API_KEY) return { movies, liveSynced: false };

  const currentYear = new Date().getUTCFullYear();
  const candidates = movies.filter((m) => {
    const y = Number(m.year);
    return Number.isFinite(y) && y >= currentYear - 1;
  });

  const targets = candidates.slice(0, 10);
  if (targets.length === 0) return { movies, liveSynced: false };

  const updates = new Map<number, Partial<Movie>>();
  let successCount = 0;

  await Promise.allSettled(
    targets.map(async (movie) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      try {
        const url = `${OMDB_BASE_URL}?t=${encodeURIComponent(movie.title)}&apikey=${OMDB_API_KEY}`;
        const res = await fetch(url, {
          signal: controller.signal,
          next: { revalidate: revalidateSeconds },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.Response !== 'True') return;

        successCount++;
        const iso = parseReleaseDateToIso(data.Released);
        const rating =
          data.imdbRating && data.imdbRating !== 'N/A' ? parseFloat(data.imdbRating) : undefined;
        const voteCount = parseOmdbVotes(data.imdbVotes);

        const patch: Partial<Movie> = {};
        if (iso) {
          patch.releaseDateIso = iso;
          patch.releaseDate = formatIsoReleaseDate(iso, 'long');
          patch.year = iso.slice(0, 4);
        }
        if (rating !== undefined && !Number.isNaN(rating)) {
          patch.rating = rating;
        }
        if (voteCount !== undefined) {
          patch.voteCount = voteCount;
        }
        if (data.Plot && data.Plot !== 'N/A' && data.Plot.length > movie.synopsis.length) {
          patch.synopsis = data.Plot;
        }
        updates.set(movie.id, patch);
      } catch {
        // Gracefully keep curated movie metadata on transient OMDb failure
      } finally {
        clearTimeout(timeout);
      }
    })
  );

  if (successCount === 0) {
    return { movies, liveSynced: false };
  }

  return {
    movies: movies.map((m) => (updates.has(m.id) ? { ...m, ...updates.get(m.id) } : m)),
    liveSynced: true,
  };
}
