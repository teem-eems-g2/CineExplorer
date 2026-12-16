'use client';

import React, { useState, useMemo } from 'react';
import { FilmIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import MovieModal from './MovieModal';
import MoviePosterCard from '@/components/MoviePosterCard';
import { allMovies, type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import {
  deduplicateMovies,
  getAvailableYears,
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
const FILTERS = ['Popular', 'Top Rated', 'Latest'];

export default function GenreSection() {
  const [activeGenre, setActiveGenre] = useState('All');
  const [activeFilter, setActiveFilter] = useState('Popular');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const { isInWatchlist, toggleWatchlist, openTrailer, region, categoryFeeds } = useWatchlist();

  const { catalogPool, isLiveCatalog } = useMemo(() => {
    const liveFeedMovies: Movie[] = [];
    let tmdbCount = 0;
    for (const feed of Object.values(categoryFeeds)) {
      if (feed.source !== 'curated_offline') {
        liveFeedMovies.push(...feed.movies);
      }
      if (feed.source === 'tmdb_live') {
        tmdbCount++;
      }
    }

    const dedupedLive = deduplicateMovies(liveFeedMovies);
    if (tmdbCount >= 2 || dedupedLive.length >= 24) {
      return { catalogPool: dedupedLive, isLiveCatalog: true };
    }
    return {
      catalogPool: deduplicateMovies([...dedupedLive, ...allMovies]),
      isLiveCatalog: dedupedLive.length > 0,
    };
  }, [categoryFeeds]);

  const availableYears = useMemo(() => getAvailableYears(catalogPool), [catalogPool]);

  const filtered = useMemo(() => {
    let list = catalogPool.filter((m) => {
      if (activeGenre !== 'All' && !m.genres.includes(activeGenre)) return false;
      const iso = resolveEffectiveReleaseIso(m, region);
      const year = iso ? iso.slice(0, 4) : m.year;
      if (selectedYear && year !== selectedYear) return false;
      return true;
    });

    if (activeFilter === 'Popular') {
      list = [...list].sort(
        (a, b) => (b.popularity ?? 0) - (a.popularity ?? 0) || b.rating - a.rating
      );
    } else if (activeFilter === 'Top Rated') {
      list = [...list].sort(
        (a, b) => b.rating - a.rating || (b.voteCount ?? 0) - (a.voteCount ?? 0)
      );
    } else if (activeFilter === 'Latest') {
      list = [...list].sort((a, b) => {
        const isoA = resolveEffectiveReleaseIso(a, region) || `${a.year}-01-01`;
        const isoB = resolveEffectiveReleaseIso(b, region) || `${b.year}-01-01`;
        return isoB.localeCompare(isoA);
      });
    }

    return list;
  }, [catalogPool, activeGenre, activeFilter, selectedYear, region]);

  const displayedMovies = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + 6);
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
              {isLiveCatalog ? 'Live Discovery Catalog' : 'Emergency Archive Catalog'}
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
                onClick={() => {
                  setActiveGenre(genre);
                  setVisibleCount(12);
                }}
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
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setVisibleCount(12);
                  }}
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
                {displayedMovies.length}
              </span>{' '}
              of{' '}
              <span className="text-cine-foreground font-semibold tabular-nums">
                {filtered.length}
              </span>{' '}
              titles
              {activeGenre !== 'All' && (
                <span>
                  {' '}
                  in <span className="text-cine-primary font-semibold">{activeGenre}</span>
                </span>
              )}
            </p>

            {(activeGenre !== 'All' || selectedYear !== '') && (
              <button
                type="button"
                onClick={() => {
                  setActiveGenre('All');
                  setSelectedYear('');
                  setVisibleCount(12);
                }}
                className="text-xs text-cine-primary hover:underline font-body font-medium"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Grid */}
          {filtered.length === 0 ? (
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
              {displayedMovies.map((movie, idx) => (
                <MoviePosterCard
                  key={movie.id}
                  movie={movie}
                  eyebrow={movie.genres[0]}
                  onClick={() => setSelectedMovie(movie)}
                  onPlayTrailer={() => openTrailer(movie)}
                  isInWatchlist={isInWatchlist(movie.id)}
                  onToggleWatchlist={() => toggleWatchlist(movie)}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                  loading={idx < 6 ? 'eager' : 'lazy'}
                />
              ))}
            </div>
          )}

          {/* Load More */}
          {hasMore && (
            <div className="flex justify-center mt-10">
              <button
                type="button"
                onClick={handleLoadMore}
                className="btn-ghost px-8 py-3 rounded-xl text-xs sm:text-sm"
              >
                Show More Titles (+6)
              </button>
            </div>
          )}
        </div>
      </section>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </>
  );
}
