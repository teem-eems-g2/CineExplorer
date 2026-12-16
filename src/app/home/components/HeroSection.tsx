'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  MagnifyingGlassIcon,
  PlayIcon,
  BookmarkIcon,
  SparklesIcon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import { searchMovies, type Movie, featuredMovie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import { getBrowserTimeZone, isMovieUpcoming, mergeUniqueMovies } from '@/lib/movieCatalog';
import MovieModal from './MovieModal';

interface HeroSlide {
  movie: Movie;
  eyebrow: string;
  backdrop: string;
}

const SUGGESTIONS = [
  'Gladiator II',
  'Wicked',
  'Oppenheimer',
  'Dune',
  'Project Hail Mary',
  'The Substance',
];

export default function HeroSection() {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [results, setResults] = useState<Movie[]>([]);
  const [searchSource, setSearchSource] = useState<string | null>(null);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalResults, setSearchTotalResults] = useState(0);
  const [searchHasMore, setSearchHasMore] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMoreSearch, setIsLoadingMoreSearch] = useState(false);
  const [searchLoadError, setSearchLoadError] = useState<string | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [hydratedSlides, setHydratedSlides] = useState<Record<string, Movie>>({});
  const fetchedSlideIdsRef = useRef<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { openTrailer, isInWatchlist, toggleWatchlist, openRoulette, categoryFeeds, region } =
    useWatchlist();

  // Build spotlight slides dynamically from live provider feeds first, falling back to curated only if offline
  const heroSlides: HeroSlide[] = useMemo(() => {
    const tz = getBrowserTimeZone();
    const hasLiveTrending = categoryFeeds.trending.source !== 'curated_offline';
    const hasLiveNowPlaying = categoryFeeds.now_playing.source !== 'curated_offline';
    const hasLiveUpcoming = categoryFeeds.upcoming.source !== 'curated_offline';

    const livePool: Movie[] = [
      ...(hasLiveTrending ? categoryFeeds.trending.movies : []),
      ...(hasLiveNowPlaying ? categoryFeeds.now_playing.movies : []),
      ...(hasLiveUpcoming ? categoryFeeds.upcoming.movies : []),
    ].filter((m) => Boolean(m.backdrop || m.poster));

    const candidates: Movie[] = [];
    for (const m of livePool) {
      if (candidates.length >= 3) break;
      if (!candidates.some((c) => c.id === m.id)) {
        candidates.push(m);
      }
    }

    // Emergency offline fallback only when live providers are unavailable or insufficient
    for (const m of [
      featuredMovie,
      ...categoryFeeds.now_playing.movies,
      ...categoryFeeds.upcoming.movies,
    ]) {
      if (candidates.length >= 3) break;
      if (!candidates.some((c) => c.id === m.id)) {
        candidates.push(m);
      }
    }

    return candidates.map((rawMovie, idx) => {
      const movie = hydratedSlides[String(rawMovie.id)] || rawMovie;
      const upcomingFlag = isMovieUpcoming(movie, new Date(), tz, region);
      const isTrendingLead =
        idx === 0 &&
        hasLiveTrending &&
        categoryFeeds.trending.movies.some((m) => m.id === movie.id);
      const eyebrow = upcomingFlag
        ? `Coming Soon · ${movie.releaseDate}`
        : isTrendingLead
          ? `Trending Spotlight · ${movie.year}`
          : idx === 0 && !hasLiveNowPlaying
            ? `Editor's Spotlight · ${movie.year}`
            : `Now Playing · ${movie.year}`;

      return {
        movie,
        eyebrow,
        backdrop: movie.backdrop || movie.poster,
      };
    });
  }, [
    categoryFeeds.trending.movies,
    categoryFeeds.trending.source,
    categoryFeeds.now_playing.movies,
    categoryFeeds.now_playing.source,
    categoryFeeds.upcoming.movies,
    categoryFeeds.upcoming.source,
    hydratedSlides,
    region,
  ]);

  // Lazily hydrate only the 3 marquee spotlight slides on demand (cached server-side 6h)
  useEffect(() => {
    for (const slide of heroSlides) {
      const m = slide.movie;
      const key = `${m.id}::${region}`;
      const needsHydration = !m.detailsHydrated && (!m.runtime || !m.director);
      if (!needsHydration || fetchedSlideIdsRef.current.has(key)) continue;

      fetchedSlideIdsRef.current.add(key);
      fetch(
        `/api/movies/${m.id}?region=${encodeURIComponent(region)}&title=${encodeURIComponent(m.title)}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.movie) {
            setHydratedSlides((prev) => ({ ...prev, [String(m.id)]: data.movie }));
          }
        })
        .catch(() => {
          // Keep existing slide summary if detail hydration fails
        });
    }
  }, [heroSlides, region]);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 8500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setSearchSource(null);
      setSearchPage(1);
      setSearchTotalResults(0);
      setSearchHasMore(false);
      setSearchLoadError(null);
      setIsSearching(false);
      return;
    }

    setHighlightedIndex(-1);
    setSearchLoadError(null);

    const controller = new AbortController();
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, region, page: '1' });
        const res = await fetch(`/api/movies/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data.movies) ? data.movies : [];
          setResults(list);
          setSearchSource(data.source || null);
          setSearchPage(Number(data.page) || 1);
          setSearchTotalResults(Number(data.totalResults) || list.length);
          setSearchHasMore(Boolean(data.hasMore));
        } else {
          throw new Error('Search request failed');
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          const offlineMatches = searchMovies(query);
          setResults(offlineMatches);
          setSearchSource('curated_offline');
          setSearchPage(1);
          setSearchTotalResults(offlineMatches.length);
          setSearchHasMore(false);
        }
      } finally {
        setIsSearching(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, region]);

  const handleLoadMoreSearch = async () => {
    if (!query.trim() || !searchHasMore || isLoadingMoreSearch) return;
    const nextPage = searchPage + 1;
    setIsLoadingMoreSearch(true);
    setSearchLoadError(null);
    try {
      const params = new URLSearchParams({ q: query, region, page: String(nextPage) });
      const res = await fetch(`/api/movies/search?${params.toString()}`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || 'Unable to load additional results.');
      }
      const incoming = Array.isArray(data.movies) ? data.movies : [];
      setResults((prev) => mergeUniqueMovies(prev, incoming));
      setSearchPage(Number(data.page) || nextPage);
      setSearchTotalResults(Number(data.totalResults) || results.length);
      setSearchHasMore(Boolean(data.hasMore));
    } catch (err) {
      setSearchLoadError(err instanceof Error ? err.message : 'Unable to load more results.');
    } finally {
      setIsLoadingMoreSearch(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0) {
      const target =
        highlightedIndex >= 0 && highlightedIndex < results.length
          ? results[highlightedIndex]
          : results[0];
      setSelectedMovie(target);
      setIsOpen(false);
      return;
    }

    if (query.trim()) {
      setIsSearching(true);
      try {
        const params = new URLSearchParams({ q: query, region });
        const res = await fetch(`/api/movies/search?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.movies && data.movies.length > 0) {
            setSelectedMovie(data.movies[0]);
            setResults(data.movies);
            setIsOpen(false);
            return;
          }
        }
      } catch {
        // Fallback to browsing below
      } finally {
        setIsSearching(false);
      }
    }

    const categoriesEl = document.getElementById('categories');
    if (categoriesEl) {
      categoriesEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectSuggestion = (s: string) => {
    setQuery(s);
    setIsOpen(true);
    inputRef.current?.focus();
  };

  const safeSlideIndex = activeSlide % heroSlides.length;
  const currentSlide = heroSlides[safeSlideIndex];
  const slideMovie = currentSlide.movie;
  const slideInWatchlist = isInWatchlist(slideMovie.id);

  return (
    <>
      <section
        className="relative flex flex-col justify-center overflow-hidden bg-cine-bg pt-28 pb-10 sm:pt-32 sm:pb-12 lg:pt-36 lg:pb-14"
        aria-label="Hero section"
      >
        {/* Cinematic Ambient Backdrop */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <AppImage
            key={slideMovie.id}
            src={currentSlide.backdrop}
            alt=""
            fill
            priority
            className="object-cover object-center opacity-35 scale-105 blur-[2px] transition-opacity duration-700"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-cine-bg via-cine-bg/90 to-cine-bg/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-cine-bg via-cine-bg/30 to-cine-bg/80" />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              background:
                'radial-gradient(circle at 75% 35%, rgba(230, 200, 150, 0.12) 0%, transparent 52%)',
            }}
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-xs font-body mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-cine-primary" />
                <span className="text-cine-primary font-semibold tracking-wide uppercase text-[11px]">
                  {currentSlide.eyebrow}
                </span>
                <span className="text-white/20">·</span>
                <span className="text-cine-foreground/80 font-medium truncate max-w-[180px] sm:max-w-none">
                  {slideMovie.title}
                </span>
              </div>

              <h1 className="hero-title text-cine-foreground mb-5">
                Cinema, Curated for{' '}
                <span className="font-editorial italic font-normal text-cine-primary">
                  Unforgettable
                </span>{' '}
                Nights.
              </h1>

              <p className="hero-sub max-w-xl mb-8">
                Track current theatrical releases, explore curated double bills, watch official HD
                trailers, and curate your personal watchlist.
              </p>

              {/* Search Bar */}
              <form onSubmit={handleSearch} className="relative mb-5">
                <div className="relative flex items-center">
                  <MagnifyingGlassIcon
                    className="w-5 h-5 text-cine-muted absolute left-4 sm:left-5 z-10 pointer-events-none"
                    aria-hidden="true"
                  />

                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setIsOpen(true);
                    }}
                    onFocus={() => {
                      if (query.trim()) setIsOpen(true);
                    }}
                    onKeyDown={(e) => {
                      const visibleCount = results.length;
                      if (!isOpen || visibleCount === 0) return;
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setHighlightedIndex((prev) => (prev + 1) % visibleCount);
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setHighlightedIndex((prev) => (prev - 1 + visibleCount) % visibleCount);
                      }
                    }}
                    placeholder="Search title, cast, or genre..."
                    className="search-input w-full pl-11 sm:pl-13 pr-24 sm:pr-40 py-3.5 sm:py-4 rounded-xl text-sm sm:text-base"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-label="Search movies, shows, or actors"
                    aria-expanded={isOpen && query.trim().length > 0}
                    aria-controls="hero-search-listbox"
                    aria-activedescendant={
                      highlightedIndex >= 0 ? `hero-search-opt-${highlightedIndex}` : undefined
                    }
                  />

                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setIsOpen(false);
                        inputRef.current?.focus();
                      }}
                      className="absolute right-24 sm:right-40 p-1.5 rounded-lg text-cine-muted hover:text-cine-foreground transition-colors"
                      aria-label="Clear search"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="submit"
                    className="btn-primary absolute right-1.5 px-4 sm:px-6 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm whitespace-nowrap"
                    aria-label="Search films"
                  >
                    <span className="hidden sm:inline">Explore Films</span>
                    <span className="sm:hidden">Search</span>
                  </button>
                </div>

                {/* Live Search Dropdown */}
                {isOpen && query.trim().length > 0 && (
                  <div
                    ref={dropdownRef}
                    className="absolute left-0 right-0 top-full mt-2 z-50 glass-dark rounded-2xl border border-white/12 shadow-card-hover overflow-hidden p-2 animate-fade-in"
                  >
                    <div className="px-3.5 py-2 text-xs font-body text-cine-muted border-b border-white/[0.08] flex justify-between items-center">
                      <span>
                        {isSearching ? (
                          <span className="text-cine-primary font-medium">
                            Searching global catalog...
                          </span>
                        ) : (
                          <>
                            Showing{' '}
                            <strong className="text-cine-foreground font-semibold">
                              {results.length}
                            </strong>
                            {searchTotalResults > results.length && (
                              <>
                                {' '}
                                of{' '}
                                <strong className="text-cine-foreground font-semibold">
                                  {searchTotalResults.toLocaleString()}
                                </strong>
                              </>
                            )}{' '}
                            {results.length === 1 ? 'title' : 'titles'}
                            {searchSource && (
                              <span className="ml-2 text-[10px] uppercase tracking-wider text-cine-primary/80">
                                ·{' '}
                                {searchSource === 'tmdb_live'
                                  ? 'TMDB Live'
                                  : searchSource === 'omdb_global'
                                    ? 'OMDb Live'
                                    : 'Emergency Fallback'}
                              </span>
                            )}
                          </>
                        )}
                      </span>
                      <span className="text-[11px] hidden sm:inline">
                        Press Enter for top match
                      </span>
                    </div>

                    {isSearching && results.length === 0 ? (
                      <div className="p-6 text-center text-sm font-body text-cine-muted">
                        Searching catalog for &ldquo;{query}&rdquo;...
                      </div>
                    ) : results.length === 0 ? (
                      <div className="p-6 text-center text-sm font-body text-cine-muted">
                        No titles found matching &ldquo;{query}&rdquo;. Try another title or browse
                        categories below.
                      </div>
                    ) : (
                      <div
                        id="hero-search-listbox"
                        role="listbox"
                        aria-label="Search results"
                        className="max-h-96 overflow-y-auto space-y-1 py-1.5"
                      >
                        {results.map((movie, idx) => {
                          const inWatchlist = isInWatchlist(movie.id);
                          const isHighlighted = idx === highlightedIndex;
                          return (
                            <div
                              key={movie.id}
                              id={`hero-search-opt-${idx}`}
                              role="option"
                              aria-selected={isHighlighted}
                              className={`flex items-center gap-3.5 p-2 rounded-xl transition-colors group cursor-pointer ${
                                isHighlighted ? 'bg-white/10' : 'hover:bg-white/[0.06]'
                              }`}
                              onMouseEnter={() => setHighlightedIndex(idx)}
                              onClick={() => {
                                setSelectedMovie(movie);
                                setIsOpen(false);
                              }}
                            >
                              <div className="relative w-11 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-cine-surface">
                                <AppImage
                                  src={movie.poster}
                                  alt={movie.title}
                                  fill
                                  className="object-cover"
                                  sizes="44px"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-display font-bold text-sm text-cine-foreground group-hover:text-cine-primary truncate transition-colors">
                                    {movie.title}
                                  </h4>
                                  <span className="text-xs text-cine-muted flex-shrink-0">
                                    {movie.year}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  {movie.rating > 0 ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-cine-gold">
                                      <StarIcon className="w-3 h-3" />
                                      {movie.rating.toFixed(1)}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-display font-semibold text-cine-primary">
                                      TBA
                                    </span>
                                  )}
                                  <span className="text-cine-muted text-xs">·</span>
                                  <span className="text-xs text-cine-muted truncate font-body">
                                    {movie.genres.join(', ')}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openTrailer(movie);
                                    setIsOpen(false);
                                  }}
                                  className="w-8 h-8 rounded-lg bg-white/[0.06] text-cine-foreground hover:bg-cine-primary hover:text-cine-bg transition-colors flex items-center justify-center"
                                  title="Watch Trailer"
                                  aria-label={`Watch trailer for ${movie.title}`}
                                >
                                  <PlayIcon className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleWatchlist(movie);
                                  }}
                                  className={`w-8 h-8 rounded-lg transition-colors flex items-center justify-center ${
                                    inWatchlist
                                      ? 'bg-cine-primary text-cine-bg'
                                      : 'bg-white/[0.06] text-cine-muted hover:text-cine-foreground'
                                  }`}
                                  title={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                                  aria-label={
                                    inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'
                                  }
                                >
                                  {inWatchlist ? (
                                    <BookmarkSolidIcon className="w-3.5 h-3.5" />
                                  ) : (
                                    <BookmarkIcon className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}

                        {(searchHasMore || searchLoadError) && (
                          <div className="pt-2 pb-1 px-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
                            {searchLoadError ? (
                              <span className="text-[11px] text-amber-300 font-body">
                                {searchLoadError}
                              </span>
                            ) : (
                              <span className="text-[11px] text-cine-muted font-body">
                                {results.length} of {searchTotalResults.toLocaleString()} shown
                              </span>
                            )}
                            {searchHasMore && (
                              <button
                                type="button"
                                onClick={handleLoadMoreSearch}
                                disabled={isLoadingMoreSearch}
                                className="px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-cine-primary hover:text-cine-bg text-cine-foreground text-xs font-display font-semibold transition-colors disabled:opacity-60"
                              >
                                {isLoadingMoreSearch ? 'Loading...' : 'Load More Results'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </form>

              {/* Quick Suggestions & Roulette */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-cine-muted font-body mr-0.5">Popular:</span>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSelectSuggestion(s)}
                    className="text-xs px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-cine-foreground/75 hover:text-cine-primary hover:border-cine-primary/35 transition-colors font-body"
                  >
                    {s}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={openRoulette}
                  className="text-xs px-3.5 py-1 rounded-full bg-cine-primary/12 border border-cine-primary/30 hover:border-cine-primary text-cine-primary font-display font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <SparklesIcon className="w-3.5 h-3.5" />
                  <span>Cinema Roulette</span>
                </button>
              </div>
            </div>

            {/* Right Column: Spotlight Film Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl bg-cine-bg-secondary/90 border border-white/10 p-4 sm:p-5 shadow-card-hover max-w-md mx-auto lg:ml-auto">
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-[11px] font-display font-bold uppercase tracking-[0.18em] text-cine-primary">
                    On the Marquee
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                      }
                      className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-cine-foreground/70 hover:text-cine-foreground hover:border-white/25 transition-colors"
                      aria-label="Previous spotlight film"
                    >
                      <ChevronLeftIcon className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-mono text-cine-muted px-1.5 tabular-nums">
                      0{safeSlideIndex + 1} / 0{heroSlides.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                      className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-cine-foreground/70 hover:text-cine-foreground hover:border-white/25 transition-colors"
                      aria-label="Next spotlight film"
                    >
                      <ChevronRightIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex gap-3.5 xl:gap-4 items-stretch">
                  <div
                    onClick={() => setSelectedMovie(slideMovie)}
                    className="relative w-24 sm:w-28 xl:w-36 aspect-[2/3] rounded-xl overflow-hidden flex-shrink-0 cursor-pointer border border-white/10 group"
                  >
                    <AppImage
                      key={slideMovie.poster}
                      src={slideMovie.poster}
                      alt={`${slideMovie.title} poster`}
                      fill
                      priority
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="150px"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        {slideMovie.rating > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cine-gold/15 border border-cine-gold/25 text-cine-gold text-xs font-display font-bold">
                            <StarIcon className="w-3 h-3" />
                            {slideMovie.rating.toFixed(1)}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-cine-primary/15 border border-cine-primary/25 text-cine-primary text-[11px] font-display font-semibold">
                            Preview
                          </span>
                        )}
                        <span className="text-xs text-cine-muted font-body">{slideMovie.year}</span>
                        {slideMovie.runtime && (
                          <span className="text-xs text-cine-muted font-body hidden sm:inline">
                            · {slideMovie.runtime}
                          </span>
                        )}
                      </div>

                      <h2 className="font-display font-bold text-lg sm:text-xl text-cine-foreground leading-snug line-clamp-2 mb-1.5">
                        {slideMovie.title}
                      </h2>

                      {slideMovie.tagline && (
                        <p className="font-editorial italic text-sm text-cine-primary/90 mb-2 line-clamp-1">
                          &ldquo;{slideMovie.tagline}&rdquo;
                        </p>
                      )}

                      <p className="text-xs text-cine-muted font-body line-clamp-3 leading-relaxed">
                        {slideMovie.synopsis}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-3 mt-3 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => openTrailer(slideMovie)}
                        className="btn-accent flex-1 min-w-0 py-2 px-2.5 xl:px-3 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <PlayIcon className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Trailer</span>
                      </button>

                      <Link
                        href={`/movie/${slideMovie.id}`}
                        className="btn-ghost py-2 px-2.5 xl:px-3 rounded-lg text-xs whitespace-nowrap flex-shrink-0"
                      >
                        Details
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggleWatchlist(slideMovie)}
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors flex-shrink-0 ${
                          slideInWatchlist
                            ? 'bg-cine-primary border-cine-primary text-cine-bg'
                            : 'bg-white/[0.04] border-white/12 text-cine-foreground/75 hover:text-cine-foreground'
                        }`}
                        aria-label={slideInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                      >
                        {slideInWatchlist ? (
                          <BookmarkSolidIcon className="w-3.5 h-3.5" />
                        ) : (
                          <BookmarkIcon className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 mt-4 pt-3 border-t border-white/[0.06]">
                  {heroSlides.map((slide, idx) => (
                    <button
                      key={slide.movie.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className={`h-1 rounded-full transition-all duration-300 ${
                        safeSlideIndex === idx
                          ? 'flex-1 bg-cine-primary'
                          : 'w-6 bg-white/15 hover:bg-white/30'
                      }`}
                      aria-label={`Show ${slide.movie.title}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </>
  );
}
