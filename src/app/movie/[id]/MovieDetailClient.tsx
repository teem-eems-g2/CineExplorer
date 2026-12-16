'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  BookmarkIcon,
  CalendarIcon,
  ClockIcon,
  PlayIcon,
  ShareIcon,
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import CastAvatar from '@/components/CastAvatar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MoviePosterCard from '@/components/MoviePosterCard';
import { type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import { useTrailer } from '@/hooks/useTrailer';

interface MovieDetailClientProps {
  movie: Movie;
  similarMovies: Movie[];
}

export default function MovieDetailClient({ movie, similarMovies }: MovieDetailClientProps) {
  const [isPlayingTrailer, setIsPlayingTrailer] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const { isInWatchlist, toggleWatchlist, ratings, rateMovie, showToast, openTrailer } =
    useWatchlist();
  const {
    embedUrl,
    directUrl,
    isLoading: isResolvingTrailer,
  } = useTrailer(movie, isPlayingTrailer);

  const inWatchlist = isInWatchlist(movie.id);
  const userRating = ratings[movie.id] || 0;

  const handleShare = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Film link copied to clipboard.', 'success');
    }
  };

  return (
    <div className="min-h-screen bg-cine-bg flex flex-col text-cine-foreground">
      <Header />

      <main id="main-content" className="flex-1 pt-24 pb-20">
        {/* Breadcrumb & Share */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pt-3 pb-6 flex items-center justify-between gap-4">
          <Link
            href="/home"
            className="inline-flex items-center gap-2 text-sm font-body font-medium text-cine-muted hover:text-cine-primary transition-colors"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Back to Explorer</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="btn-ghost text-xs px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5"
          >
            <ShareIcon className="w-3.5 h-3.5" />
            <span>Share Film</span>
          </button>
        </div>

        {/* Cinema Stage / Trailer Player */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 mb-12">
          <div
            className={`relative w-full rounded-3xl overflow-hidden border border-white/10 shadow-card-hover bg-cine-surface ${
              isPlayingTrailer
                ? 'aspect-video max-h-[560px]'
                : 'min-h-[340px] sm:min-h-[420px] lg:min-h-[500px] flex items-end sm:items-center'
            }`}
          >
            {isPlayingTrailer ? (
              <div className="relative w-full h-full bg-black">
                {isResolvingTrailer && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/85 z-10">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-9 h-9 border-2 border-cine-primary border-t-transparent rounded-full animate-spin" />
                      <p className="text-xs text-cine-muted font-display tracking-wider uppercase">
                        Connecting stream for {movie.title}...
                      </p>
                    </div>
                  </div>
                )}
                {embedUrl && (
                  <iframe
                    key={embedUrl}
                    src={embedUrl}
                    title={`${movie.title} official trailer`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="w-full h-full border-0"
                  />
                )}
                <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
                  <button
                    type="button"
                    onClick={() => setIsPlayingTrailer(false)}
                    className="pointer-events-auto px-3.5 py-2 rounded-xl glass-dark text-xs font-display font-semibold text-white hover:bg-white/20 transition-colors"
                  >
                    ← Close Player
                  </button>
                  <a
                    href={directUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pointer-events-auto px-3.5 py-2 rounded-xl glass-dark text-xs font-display font-semibold text-white hover:bg-white/20 transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>Watch on YouTube</span>
                    <ArrowUpRightIcon className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <>
                {/* Atmospheric backdrop */}
                <div className="absolute inset-0 z-0 pointer-events-none">
                  <AppImage
                    src={movie.backdrop || movie.poster}
                    alt={`${movie.title} backdrop`}
                    fill
                    priority
                    className="object-cover scale-105 blur-[3px] opacity-55"
                    sizes="100vw"
                  />
                </div>
                <div className="absolute inset-0 z-[1] bg-gradient-to-t from-cine-bg via-cine-bg/55 to-cine-bg/30 pointer-events-none" />
                <div className="absolute inset-0 z-[1] bg-gradient-to-r from-cine-bg/95 via-cine-bg/65 to-transparent pointer-events-none" />

                {/* Editorial Foreground Layout */}
                <div className="relative z-10 h-full flex flex-col justify-end sm:justify-center p-5 sm:p-10 lg:p-14">
                  <div className="flex flex-row items-end gap-4 sm:gap-6 lg:gap-8 max-w-4xl">
                    {/* Sharp 2:3 Poster Frame */}
                    <div className="relative w-24 sm:w-36 md:w-44 aspect-[2/3] rounded-xl sm:rounded-2xl overflow-hidden border border-white/15 shadow-card-hover flex-shrink-0">
                      <AppImage
                        src={movie.poster}
                        alt={`${movie.title} poster`}
                        fill
                        priority
                        className="object-cover"
                        sizes="180px"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        {movie.rating > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-cine-gold/15 border border-cine-gold/30 text-cine-gold font-display font-bold">
                            <StarIcon className="w-3.5 h-3.5" />
                            {movie.rating.toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-xs px-2.5 py-1 rounded-lg bg-cine-primary/15 border border-cine-primary/30 text-cine-primary font-display font-semibold">
                            Awaiting Release
                          </span>
                        )}
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 font-body text-cine-foreground/85">
                          {movie.year}
                        </span>
                        {movie.runtime && (
                          <span className="text-xs px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 font-body text-cine-foreground/85">
                            {movie.runtime}
                          </span>
                        )}
                      </div>

                      <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-cine-foreground tracking-tight leading-tight mb-3">
                        {movie.title}
                      </h1>

                      {movie.tagline && (
                        <p className="font-editorial italic text-base sm:text-xl text-cine-primary/90 mb-5">
                          &ldquo;{movie.tagline}&rdquo;
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setIsPlayingTrailer(true)}
                          className="btn-accent inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm"
                          aria-label={`Play trailer for ${movie.title}`}
                        >
                          <PlayIcon className="w-4 h-4 fill-current" />
                          <span>Play Official Trailer</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleWatchlist(movie)}
                          className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-display font-semibold border transition-colors ${
                            inWatchlist
                              ? 'bg-cine-primary border-cine-primary text-cine-bg'
                              : 'btn-ghost'
                          }`}
                        >
                          {inWatchlist ? (
                            <BookmarkSolidIcon className="w-4 h-4" />
                          ) : (
                            <BookmarkIcon className="w-4 h-4" />
                          )}
                          <span>{inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {isPlayingTrailer && (
            <div className="mt-3 px-5 py-2.5 rounded-xl bg-cine-surface border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-cine-muted font-body">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Official Cinema Stream HD</span>
              </div>
              <div className="flex items-center gap-2">
                <span>Playback blocked by browser or region?</span>
                <a
                  href={directUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cine-primary hover:underline font-display font-semibold inline-flex items-center gap-1"
                >
                  <span>Watch on YouTube</span>
                  <ArrowUpRightIcon className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Primary Column */}
          <div className="lg:col-span-2 space-y-10">
            <div>
              <h2 className="section-label mb-3">Synopsis</h2>
              <p className="text-cine-foreground/85 font-body text-base leading-relaxed">
                {movie.synopsis || 'Synopsis details are not yet published for this title.'}
              </p>
            </div>

            {/* User Rating Widget */}
            <div className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-base text-cine-foreground mb-1">
                  Rate This Film
                </h3>
                <p className="text-xs text-cine-muted font-body">
                  Saved locally to your CineExplorer profile
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-0.5 sm:gap-1">
                {Array.from({ length: 10 }).map((_, i) => {
                  const star = i + 1;
                  const active = (hoverRating || userRating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => rateMovie(movie.id, star)}
                      className="p-1 hover:scale-110 transition-transform"
                      aria-label={`Rate ${star} out of 10`}
                      aria-pressed={userRating === star}
                    >
                      <StarIcon
                        className={`w-4 h-4 transition-colors ${
                          active ? 'text-cine-gold' : 'text-white/15'
                        }`}
                      />
                    </button>
                  );
                })}
                {userRating > 0 && (
                  <span className="text-xs font-display font-bold text-cine-primary ml-2 tabular-nums">
                    {userRating}/10
                  </span>
                )}
              </div>
            </div>

            {/* Cast Gallery */}
            <div>
              <h2 className="section-label mb-4">Cast &amp; Characters</h2>
              {movie.cast.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {movie.cast.map((actor) => (
                    <div
                      key={actor.name}
                      className="flex items-center gap-3 glass-card rounded-xl p-3"
                    >
                      <CastAvatar
                        name={actor.name}
                        photo={actor.photo}
                        size={44}
                        className="w-11 h-11"
                      />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-cine-foreground truncate">
                          {actor.name}
                        </p>
                        {actor.role && (
                          <p className="text-xs text-cine-muted font-body truncate">{actor.role}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-cine-muted font-body">
                  Cast credits have not been published for this release yet.
                </p>
              )}
            </div>
          </div>

          {/* Sidebar Metadata */}
          <aside className="space-y-6">
            <div className="glass-card rounded-2xl p-6 space-y-5">
              {movie.director && (
                <div>
                  <p className="text-[11px] font-body font-bold uppercase tracking-widest text-cine-muted mb-1">
                    Director
                  </p>
                  <p className="font-display font-bold text-base text-cine-foreground">
                    {movie.director}
                  </p>
                </div>
              )}

              <div className={movie.director ? 'pt-4 border-t border-white/[0.08]' : ''}>
                <p className="text-[11px] font-body font-bold uppercase tracking-widest text-cine-muted mb-2">
                  Genres
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {movie.genres.map((g) => (
                    <span
                      key={g}
                      className="text-xs px-2.5 py-1 rounded-lg bg-cine-primary/10 border border-cine-primary/25 text-cine-primary font-semibold"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-cine-muted font-body">
                  <CalendarIcon className="w-4 h-4 text-cine-primary/70" />
                  Release Date
                </span>
                <span className="font-body font-semibold text-sm text-cine-foreground">
                  {movie.releaseDate || 'TBA'}
                </span>
              </div>

              {movie.runtime && (
                <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs text-cine-muted font-body">
                    <ClockIcon className="w-4 h-4 text-cine-primary/70" />
                    Runtime
                  </span>
                  <span className="font-body font-semibold text-sm text-cine-foreground">
                    {movie.runtime}
                  </span>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Similar Movies */}
        {similarMovies.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 mt-16 pt-12 border-t border-white/[0.06]">
            <div className="mb-8">
              <p className="section-label mb-2">Recommendations</p>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-cine-foreground tracking-tight">
                More Like This
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {similarMovies.map((similar) => (
                <MoviePosterCard
                  key={similar.id}
                  movie={similar}
                  href={`/movie/${similar.id}`}
                  onPlayTrailer={() => openTrailer(similar)}
                  isInWatchlist={isInWatchlist(similar.id)}
                  onToggleWatchlist={() => toggleWatchlist(similar)}
                  sizes="(max-width: 640px) 50vw, 200px"
                  loading="eager"
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
