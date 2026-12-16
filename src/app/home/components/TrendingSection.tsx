'use client';

import React, { useState, useRef } from 'react';
import {
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  FilmIcon,
  GlobeAltIcon,
} from '@heroicons/react/24/outline';
import MovieModal from './MovieModal';
import MoviePosterCard from '@/components/MoviePosterCard';
import { type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import {
  type DiscoveryCategory,
  formatIsoReleaseDate,
  getBrowserTimeZone,
  isMovieReleasingToday,
  resolveEffectiveReleaseIso,
} from '@/lib/movieCatalog';

const TABS: { id: DiscoveryCategory; label: string; description: string }[] = [
  { id: 'now_playing', label: 'New Releases', description: 'In theaters & recently premiered' },
  { id: 'trending', label: 'Trending', description: 'Most discussed across cinema' },
  { id: 'toprated', label: 'Top Rated', description: 'Vote-qualified acclaim' },
  { id: 'upcoming', label: 'Coming Soon', description: 'Upcoming theatrical dates' },
];

const HEADERS: Record<DiscoveryCategory, { title: string; label: string }> = {
  now_playing: {
    title: 'New Releases',
    label: 'Now Playing & Recent Premieres',
  },
  trending: {
    title: 'Trending Now',
    label: 'Audience Momentum',
  },
  toprated: {
    title: 'Top Rated Cinema',
    label: 'Highest Acclaim',
  },
  upcoming: {
    title: 'Coming Soon',
    label: 'Upcoming Release Calendar',
  },
};

const REGIONS = [
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'CA', label: 'Canada' },
  { code: 'AU', label: 'Australia' },
  { code: 'GLOBAL', label: 'Global' },
];

function formatRelativeSync(fetchedAt: number | null, source: string): string {
  if (!fetchedAt) return 'Catalog Active';
  const diffSec = Math.max(0, Math.round((Date.now() - fetchedAt) / 1000));
  const prefix =
    source === 'tmdb_live' ? 'TMDB Live' : source === 'omdb_synced' ? 'Live Synced' : 'Date-Sorted';
  if (diffSec < 60) return `${prefix} · Just now`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${prefix} · ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${prefix} · ${hrs}h ago`;
}

function getCardMetaBadge(
  movie: Movie,
  category: DiscoveryCategory,
  region: string
): string | undefined {
  const tz = getBrowserTimeZone();
  if (category === 'now_playing') {
    if (isMovieReleasingToday(movie, new Date(), tz, region)) {
      return 'Opens Today';
    }
    const iso = resolveEffectiveReleaseIso(movie, region);
    return iso ? formatIsoReleaseDate(iso, 'short') : undefined;
  }

  if (category === 'upcoming') {
    const iso = resolveEffectiveReleaseIso(movie, region);
    return iso ? `Opens ${formatIsoReleaseDate(iso, 'short')}` : 'TBA';
  }

  if (category === 'toprated' && movie.voteCount && movie.voteCount >= 1000) {
    const k = Math.round(movie.voteCount / 1000);
    return `${k}K votes`;
  }

  return undefined;
}

export default function TrendingSection() {
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const {
    isInWatchlist,
    toggleWatchlist,
    openTrailer,
    activeCategory,
    setActiveCategory,
    categoryFeeds,
    loadCategoryFeed,
    loadMoreCategoryMovies,
    region,
    setRegion,
  } = useWatchlist();

  const currentFeed = categoryFeeds[activeCategory];
  const movies = currentFeed.movies;
  const isExpandedGrid = currentFeed.page > 1 || movies.length > 24;

  const scroll = (dir: 'left' | 'right') => {
    if (!trackRef.current) return;
    const amount = Math.min(480, trackRef.current.clientWidth * 0.75);
    trackRef.current.scrollBy({ left: dir === 'right' ? amount : -amount, behavior: 'smooth' });
  };

  const handleTabSelect = (cat: DiscoveryCategory) => {
    setActiveCategory(cat);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = TABS[nextIdx];
      handleTabSelect(targetTab.id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <>
      <section
        id="trending"
        className="pt-10 pb-20 sm:pt-12 sm:pb-24 px-4 sm:px-6 lg:px-12 bg-cine-bg border-t border-white/[0.06]"
        aria-labelledby="trending-heading"
      >
        <div className="max-w-7xl mx-auto">
          {/* Editorial Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
                <p className="section-label">{HEADERS[activeCategory].label}</p>
                <span className="text-white/20">·</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-body font-medium text-cine-foreground/80">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      currentFeed.degraded
                        ? 'bg-amber-400'
                        : currentFeed.source === 'tmdb_live'
                          ? 'bg-emerald-400'
                          : 'bg-cine-primary'
                    }`}
                  />
                  <span>{formatRelativeSync(currentFeed.fetchedAt, currentFeed.source)}</span>
                </span>
              </div>

              <h2
                id="trending-heading"
                className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-cine-foreground tracking-tight"
              >
                {HEADERS[activeCategory].title}
              </h2>
            </div>

            {/* Region & Refresh Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-cine-surface border border-white/10 text-xs text-cine-muted">
                <GlobeAltIcon className="w-3.5 h-3.5 text-cine-primary flex-shrink-0" />
                <label htmlFor="discovery-region" className="sr-only">
                  Release Region
                </label>
                <select
                  id="discovery-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="bg-transparent text-xs font-display font-semibold text-cine-foreground focus:outline-none cursor-pointer pr-1"
                  aria-label="Filter release dates by region"
                >
                  {REGIONS.map((r) => (
                    <option key={r.code} value={r.code} className="bg-cine-bg text-cine-foreground">
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => loadCategoryFeed(activeCategory, { force: true })}
                disabled={currentFeed.isLoading || currentFeed.isRefreshing}
                className="h-9 px-3 rounded-lg bg-cine-surface border border-white/10 hover:border-cine-primary/40 text-xs font-display font-semibold text-cine-foreground/80 hover:text-cine-foreground transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                title="Refresh this movie shelf"
                aria-label="Refresh active category"
              >
                <ArrowPathIcon
                  className={`w-3.5 h-3.5 ${
                    currentFeed.isLoading || currentFeed.isRefreshing ? 'animate-spin' : ''
                  }`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Architectural Category Navigation Bar */}
          <div className="border-b border-white/[0.08] mb-8">
            <div
              className="flex items-center gap-2 sm:gap-6 overflow-x-auto no-scrollbar -mb-px"
              role="tablist"
              aria-label="Movie discovery categories"
            >
              {TABS.map((tab, idx) => {
                const active = activeCategory === tab.id;
                const count = categoryFeeds[tab.id].movies.length;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={active}
                    aria-controls={`panel-${tab.id}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => handleTabSelect(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`relative pb-3.5 pt-2 px-1 text-sm font-display font-semibold whitespace-nowrap transition-colors duration-200 flex items-center gap-2 ${
                      active
                        ? 'text-cine-foreground'
                        : 'text-cine-muted hover:text-cine-foreground/85'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md tabular-nums ${
                          active
                            ? 'bg-cine-primary/20 text-cine-primary'
                            : 'bg-white/[0.05] text-cine-muted'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                    {active && (
                      <span
                        className="absolute left-0 right-0 bottom-0 h-[2px] bg-cine-primary rounded-full"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Non-blocking Degraded / Stale Fallback Banner */}
          {currentFeed.degraded && currentFeed.error && (
            <div
              role="status"
              className="mb-6 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200/90 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <ExclamationTriangleIcon className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>{currentFeed.error}</span>
              </div>
              <button
                type="button"
                onClick={() => loadCategoryFeed(activeCategory, { force: true })}
                className="font-display font-semibold text-amber-300 hover:underline"
              >
                Retry Sync
              </button>
            </div>
          )}

          {/* Tab Panel Content */}
          <div
            role="tabpanel"
            id={`panel-${activeCategory}`}
            aria-labelledby={`tab-${activeCategory}`}
          >
            {currentFeed.isLoading && movies.length === 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="poster-ratio rounded-xl bg-cine-surface border border-white/[0.06] shimmer"
                  />
                ))}
              </div>
            ) : movies.length === 0 ? (
              <div className="glass-card rounded-2xl p-10 text-center max-w-md mx-auto">
                <div className="w-11 h-11 rounded-xl bg-cine-primary/10 border border-cine-primary/25 text-cine-primary flex items-center justify-center mx-auto mb-3">
                  <FilmIcon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base text-cine-foreground mb-1">
                  No titles currently scheduled
                </h3>
                <p className="text-xs text-cine-muted font-body mb-4">
                  Try switching release region or refreshing the live movie feed.
                </p>
                <button
                  type="button"
                  onClick={() => loadCategoryFeed(activeCategory, { force: true })}
                  className="btn-primary px-5 py-2 rounded-xl text-xs"
                >
                  Retry Feed
                </button>
              </div>
            ) : (
              <>
                {isExpandedGrid ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                    {movies.map((movie, i) => (
                      <MoviePosterCard
                        key={`${activeCategory}-${movie.id}-${i}`}
                        movie={movie}
                        rank={activeCategory === 'trending' && i < 3 ? i + 1 : undefined}
                        metaBadge={getCardMetaBadge(movie, activeCategory, region)}
                        region={region}
                        onClick={() => setSelectedMovie(movie)}
                        onPlayTrailer={() => openTrailer(movie)}
                        isInWatchlist={isInWatchlist(movie.id)}
                        onToggleWatchlist={() => toggleWatchlist(movie)}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                        loading={i < 12 ? 'eager' : 'lazy'}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => scroll('left')}
                      className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-30 w-10 h-10 rounded-full bg-cine-bg-secondary/95 border border-white/15 items-center justify-center text-cine-foreground hover:border-cine-primary/50 hover:text-cine-primary transition-colors shadow-card"
                      aria-label="Scroll carousel left"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>

                    <div ref={trackRef} className="carousel-track">
                      {movies.map((movie, i) => (
                        <div
                          key={`${activeCategory}-${movie.id}-${i}`}
                          className="carousel-item w-[178px] sm:w-[212px]"
                          data-stagger
                        >
                          <MoviePosterCard
                            movie={movie}
                            rank={activeCategory === 'trending' && i < 3 ? i + 1 : undefined}
                            metaBadge={getCardMetaBadge(movie, activeCategory, region)}
                            region={region}
                            onClick={() => setSelectedMovie(movie)}
                            onPlayTrailer={() => openTrailer(movie)}
                            isInWatchlist={isInWatchlist(movie.id)}
                            onToggleWatchlist={() => toggleWatchlist(movie)}
                            sizes="212px"
                            loading={i < 6 ? 'eager' : 'lazy'}
                          />
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => scroll('right')}
                      className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-30 w-10 h-10 rounded-full bg-cine-bg-secondary/95 border border-white/15 items-center justify-center text-cine-foreground hover:border-cine-primary/50 hover:text-cine-primary transition-colors shadow-card"
                      aria-label="Scroll carousel right"
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Pagination Bar & Graceful Load-More Controls */}
                <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 border-t border-white/[0.06]">
                  <p className="text-xs text-cine-muted font-body tabular-nums">
                    Showing{' '}
                    <span className="text-cine-foreground font-semibold">{movies.length}</span>
                    {currentFeed.totalResults > movies.length && (
                      <>
                        {' '}
                        of{' '}
                        <span className="text-cine-foreground font-semibold">
                          {currentFeed.totalResults.toLocaleString()}
                        </span>
                      </>
                    )}{' '}
                    {HEADERS[activeCategory].title.toLowerCase()} titles
                  </p>

                  <div className="flex items-center gap-3">
                    {currentFeed.loadMoreError && (
                      <span className="text-xs text-amber-300 font-body">
                        {currentFeed.loadMoreError}
                      </span>
                    )}

                    {currentFeed.hasMore ? (
                      <button
                        type="button"
                        onClick={() => loadMoreCategoryMovies(activeCategory)}
                        disabled={currentFeed.isLoadingMore}
                        className="btn-ghost px-6 py-2.5 rounded-xl text-xs font-display font-semibold inline-flex items-center gap-2 disabled:opacity-60"
                      >
                        {currentFeed.isLoadingMore ? (
                          <>
                            <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
                            <span>Loading More...</span>
                          </>
                        ) : currentFeed.loadMoreError ? (
                          <span>Retry Load More</span>
                        ) : (
                          <span>Load More Titles</span>
                        )}
                      </button>
                    ) : (
                      currentFeed.page > 1 && (
                        <span className="text-xs text-cine-muted font-body">
                          End of available results
                        </span>
                      )
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </>
  );
}
