'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowPathIcon,
  ChevronDownIcon,
  ExclamationTriangleIcon,
  FilmIcon,
} from '@heroicons/react/24/outline';
import MovieModal from './MovieModal';
import MoviePosterCard from '@/components/MoviePosterCard';
import { allMovies, type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import {
  getAvailableYears,
  getBrowserTimeZone,
  mergeUniqueMovies,
  resolveEffectiveReleaseIso,
} from '@/lib/movieCatalog';

const GENRES = [
  'All',
  'Action',
  'Drama',
  'Comedy',
  'Thriller',
  'Sci-Fi',
  'Horror',
  'Romance',
  'Animation',
];
const FILTERS = ['Popular', 'Top Rated', 'Latest'] as const;

export default function GenreSection() {
  const [activeGenre, setActiveGenre] = useState('All');
  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>('Popular');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [movies, setMovies] = useState<Movie[]>(() => allMovies.slice(0, 20));
  const [source, setSource] = useState<string>('tmdb_live');
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState<number>(allMovies.length);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  const { isInWatchlist, toggleWatchlist, openTrailer, region } = useWatchlist();
  const availableYears = useMemo(() => getAvailableYears(allMovies), []);

  const fetchDiscoverPage = useCallback(
    async (
      targetPage: number,
      append: boolean,
      genre = activeGenre,
      year = selectedYear,
      sort = activeFilter
    ) => {
      const seq = ++requestSeqRef.current;
      if (append) {
        setIsLoadingMore(true);
        setErrorMsg(null);
      } else {
        setIsLoading(true);
        setErrorMsg(null);
      }

      try {
        const tz = getBrowserTimeZone();
        const params = new URLSearchParams({
          genre,
          year,
          sort,
          region,
          tz,
          page: String(targetPage),
        });
        const res = await fetch(`/api/movies/discover?${params.toString()}`);
        const data = await res.json().catch(() => null);
        if (seq !== requestSeqRef.current) return;

        if (!res.ok || !data) {
          throw new Error(data?.error || `Discovery request failed (${res.status})`);
        }

        const incoming: Movie[] = Array.isArray(data.movies) ? data.movies : [];
        setMovies((prev) => (append ? mergeUniqueMovies(prev, incoming) : incoming));
        setSource(data.source || 'tmdb_live');
        setPage(Number(data.page) || targetPage);
        setTotalResults(Number(data.totalResults) || incoming.length);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        const msg = err instanceof Error ? err.message : 'Unable to reach live discovery catalog.';
        setErrorMsg(msg);
        if (!append) {
          // Emergency offline fallback filtered cleanly
          const localFallback = allMovies.filter((m) => {
            if (genre !== 'All' && !m.genres.includes(genre)) return false;
            const iso = resolveEffectiveReleaseIso(m, region);
            const y = iso ? iso.slice(0, 4) : m.year;
            return !year || y === year;
          });
          setMovies(localFallback);
          setSource('curated_offline');
          setTotalResults(localFallback.length);
          setHasMore(false);
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [activeGenre, selectedYear, activeFilter, region]
  );

  // Load fresh page 1 whenever genre, year, sort, or region changes
  useEffect(() => {
    fetchDiscoverPage(1, false, activeGenre, selectedYear, activeFilter);
  }, [activeGenre, selectedYear, activeFilter, region, fetchDiscoverPage]);

  const handleLoadMore = () => {
    if (!hasMore || isLoadingMore || isLoading) return;
    fetchDiscoverPage(page + 1, true, activeGenre, selectedYear, activeFilter);
  };

  return (
    <>
      <section
        id="categories"
        className="py-20 sm:py-24 px-4 sm:px-6 lg:px-12 bg-cine-bg-secondary reveal-hidden"
        aria-labelledby="genre-heading"
      >
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-10">
            <p className="section-label mb-2.5">
              {source === 'tmdb_live' ? 'Live TMDB Discovery Catalog' : 'Archive Catalog'}
            </p>
            <h2
              id="genre-heading"
              className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-cine-foreground tracking-tight"
            >
              Explore by Genre &amp; Year
            </h2>
          </div>

          {/* Genre Pills */}
          <div className="flex flex-wrap gap-2 mb-7" role="group" aria-label="Genre filters">
            {GENRES.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setActiveGenre(genre)}
                className={`genre-pill px-4 py-2 rounded-full text-xs sm:text-[13px] ${
                  activeGenre === genre ? 'active' : ''
                }`}
                aria-pressed={activeGenre === genre}
              >
                {genre}
              </button>
            ))}
          </div>

          {/* Sort & Year Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-cine-muted font-body font-semibold uppercase tracking-widest mr-1">
                Sort
              </span>
              <div className="inline-flex items-center gap-1 bg-cine-bg/70 border border-white/10 rounded-xl p-1">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setActiveFilter(f)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-body font-semibold whitespace-nowrap transition-colors ${
                      activeFilter === f
                        ? 'bg-cine-primary/20 text-cine-primary'
                        : 'text-cine-muted hover:text-cine-foreground'
                    }`}
                    aria-pressed={activeFilter === f}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="release-year-filter"
                className="text-xs text-cine-muted font-body hidden sm:inline"
              >
                Release Year
              </label>
              <div className="relative">
                <select
                  id="release-year-filter"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="appearance-none text-xs pl-3.5 pr-9 py-2 rounded-xl font-body font-semibold bg-cine-surface border border-white/12 text-cine-foreground hover:border-cine-primary/40 transition-colors cursor-pointer focus:outline-none focus:border-cine-primary"
                  aria-label="Filter by year"
                >
                  <option value="">All Years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y} className="bg-cine-bg text-cine-foreground">
                      {y}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="w-3.5 h-3.5 text-cine-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between mb-6">
            <p className="text-xs text-cine-muted font-body">
              Showing{' '}
              <span className="text-cine-foreground font-semibold tabular-nums">
                {movies.length}
              </span>{' '}
              of{' '}
              <span className="text-cine-foreground font-semibold tabular-nums">
                {totalResults.toLocaleString()}
              </span>{' '}
              titles
              {activeGenre !== 'All' && (
                <span>
                  {' '}
                  in <span className="text-cine-primary font-semibold">{activeGenre}</span>
                </span>
              )}
              {selectedYear && (
                <span>
                  {' '}
                  from <span className="text-cine-foreground font-semibold">{selectedYear}</span>
                </span>
              )}
            </p>

            {(activeGenre !== 'All' || selectedYear !== '' || activeFilter !== 'Popular') && (
              <button
                type="button"
                onClick={() => {
                  setActiveGenre('All');
                  setSelectedYear('');
                  setActiveFilter('Popular');
                }}
                className="text-xs text-cine-primary hover:underline font-body font-medium"
              >
                Reset filters
              </button>
            )}
          </div>

          {errorMsg && (
            <div
              role="status"
              className="mb-6 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200/90 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <ExclamationTriangleIcon className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchDiscoverPage(page, movies.length > 0)}
                className="font-display font-semibold text-amber-300 hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="poster-ratio rounded-xl bg-cine-surface border border-white/[0.06] shimmer"
                />
              ))}
            </div>
          ) : movies.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-xl bg-cine-primary/10 border border-cine-primary/25 text-cine-primary flex items-center justify-center mx-auto mb-4">
                <FilmIcon className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-cine-foreground mb-1.5">
                No titles match your filter
              </h3>
              <p className="text-xs text-cine-muted font-body mb-5">
                Try selecting a different genre or release year to explore more films.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveGenre('All');
                  setSelectedYear('');
                }}
                className="btn-primary px-5 py-2.5 rounded-xl text-xs"
              >
                Show All Titles
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {movies.map((movie, idx) => (
                <MoviePosterCard
                  key={`${movie.id}-${idx}`}
                  movie={movie}
                  eyebrow={movie.genres[0]}
                  onClick={() => setSelectedMovie(movie)}
                  onPlayTrailer={() => openTrailer(movie)}
                  isInWatchlist={isInWatchlist(movie.id)}
                  onToggleWatchlist={() => toggleWatchlist(movie)}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                  loading={idx < 12 ? 'eager' : 'lazy'}
                />
              ))}
            </div>
          )}

          {/* Load More Pagination */}
          {!isLoading && movies.length > 0 && (
            <div className="flex flex-col items-center gap-2 mt-10">
              {hasMore ? (
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="btn-ghost px-8 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {isLoadingMore ? (
                    <>
                      <ArrowPathIcon className="w-4 h-4 animate-spin" />
                      <span>Loading More Titles...</span>
                    </>
                  ) : (
                    <span>Load More Titles</span>
                  )}
                </button>
              ) : (
                page > 1 && (
                  <p className="text-xs text-cine-muted font-body">
                    All {totalResults.toLocaleString()} matching titles loaded
                  </p>
                )
              )}
            </div>
          )}
        </div>
      </section>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </>
  );
}
