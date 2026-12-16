'use client';

import React, { useState, useRef } from 'react';
import { ArrowPathIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import MovieModal from './MovieModal';
import MoviePosterCard from '@/components/MoviePosterCard';
import { trendingMovies, type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';

type TrendingTab = 'now_playing' | 'trending' | 'toprated' | 'upcoming';

const TABS: { id: TrendingTab; label: string }[] = [
  { id: 'now_playing', label: 'New Releases' },
  { id: 'trending', label: 'Trending' },
  { id: 'toprated', label: 'Top Rated' },
  { id: 'upcoming', label: 'Upcoming 2026' },
];

const HEADERS: Record<TrendingTab, { title: string; label: string }> = {
  now_playing: {
    title: 'Now in Theaters',
    label: 'Real-Time Cinema Feed',
  },
  trending: {
    title: 'Trending This Week',
    label: 'Audience Pulse',
  },
  toprated: {
    title: 'All-Time Masterpieces',
    label: 'Cinema Hall of Fame',
  },
  upcoming: {
    title: 'Anticipated 2026 Releases',
    label: 'On the Horizon',
  },
};

export default function TrendingSection() {
  const [activeTab, setActiveTab] = useState<TrendingTab>('now_playing');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const {
    isInWatchlist,
    toggleWatchlist,
    openTrailer,
    liveNowPlaying,
    isLiveLoading,
    refreshLiveMovies,
    openTmdbModal,
    tmdbKey,
  } = useWatchlist();

  const scroll = (dir: 'left' | 'right') => {
    if (!trackRef.current) return;
    const amount = 460;
    trackRef.current.scrollBy({ left: dir === 'right' ? amount : -amount, behavior: 'smooth' });
  };

  const movies: Movie[] =
    activeTab === 'now_playing'
      ? liveNowPlaying.length > 0
        ? liveNowPlaying
        : trendingMovies.now_playing
      : trendingMovies[activeTab] || trendingMovies.trending;

  return (
    <>
      <section
        id="trending"
        className="py-20 sm:py-24 px-4 sm:px-6 lg:px-12 bg-cine-bg reveal-hidden"
        aria-labelledby="trending-heading"
      >
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-2.5">
                <p className="section-label">{HEADERS[activeTab].label}</p>
                {activeTab === 'now_playing' && (
                  <button
                    type="button"
                    onClick={openTmdbModal}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-display font-semibold text-cine-foreground/80 hover:border-cine-primary/40 transition-colors"
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        tmdbKey ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    <span>{tmdbKey ? 'TMDB Live' : 'Curated Feed'}</span>
                  </button>
                )}
              </div>

              <h2
                id="trending-heading"
                className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-cine-foreground tracking-tight"
              >
                {HEADERS[activeTab].title}
              </h2>
            </div>

            {/* Single-line Tab Switcher + Refresh */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              <div
                className="inline-flex items-center gap-1 bg-cine-surface/90 border border-white/10 rounded-xl p-1 flex-nowrap"
                role="tablist"
                aria-label="Trending movie categories"
              >
                {TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-body font-semibold whitespace-nowrap transition-colors duration-200 ${
                        active
                          ? 'bg-cine-primary text-cine-bg shadow-sm'
                          : 'text-cine-muted hover:text-cine-foreground'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === 'now_playing' && (
                <button
                  type="button"
                  onClick={refreshLiveMovies}
                  disabled={isLiveLoading}
                  className="w-10 h-10 rounded-xl bg-cine-surface border border-white/10 hover:border-cine-primary/40 text-cine-muted hover:text-cine-foreground transition-colors flex items-center justify-center flex-shrink-0 disabled:opacity-50"
                  title="Refresh live releases"
                  aria-label="Refresh live releases"
                >
                  <ArrowPathIcon className={`w-4 h-4 ${isLiveLoading ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          </div>

          {/* Carousel */}
          <div className="relative">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-30 w-10 h-10 rounded-full bg-cine-bg-secondary/95 border border-white/15 items-center justify-center text-cine-foreground hover:border-cine-primary/50 hover:text-cine-primary transition-colors shadow-card"
              aria-label="Scroll left"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>

            <div ref={trackRef} className="carousel-track">
              {movies.map((movie, i) => (
                <div
                  key={`${movie.id}-${i}`}
                  className="carousel-item w-[184px] sm:w-[214px]"
                  data-stagger
                >
                  <MoviePosterCard
                    movie={movie}
                    rank={i < 3 ? i + 1 : undefined}
                    onClick={() => setSelectedMovie(movie)}
                    onPlayTrailer={() => openTrailer(movie)}
                    isInWatchlist={isInWatchlist(movie.id)}
                    onToggleWatchlist={() => toggleWatchlist(movie)}
                    sizes="214px"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scroll('right')}
              className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-30 w-10 h-10 rounded-full bg-cine-bg-secondary/95 border border-white/15 items-center justify-center text-cine-foreground hover:border-cine-primary/50 hover:text-cine-primary transition-colors shadow-card"
              aria-label="Scroll right"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </>
  );
}
