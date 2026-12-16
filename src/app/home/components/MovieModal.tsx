'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowUpRightIcon,
  BookmarkIcon,
  PlayIcon,
  ShareIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import CastAvatar from '@/components/CastAvatar';
import { type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import { useTrailer } from '@/hooks/useTrailer';

interface MovieModalProps {
  movie: Movie;
  onClose: () => void;
}

export default function MovieModal({ movie: initialMovie, onClose }: MovieModalProps) {
  const [movie, setMovie] = useState<Movie>(initialMovie);
  const [isHydratingDetails, setIsHydratingDetails] = useState(false);
  const [isPlayingTrailer, setIsPlayingTrailer] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const { isInWatchlist, toggleWatchlist, ratings, rateMovie, showToast, region, tmdbKey } =
    useWatchlist();
  const {
    embedUrl,
    directUrl,
    isLoading: isResolvingTrailer,
  } = useTrailer(movie, isPlayingTrailer);

  useEffect(() => {
    setMovie(initialMovie);
    const needsEnrichment =
      !initialMovie.detailsHydrated &&
      (!initialMovie.director || !initialMovie.runtime || initialMovie.cast.length === 0);
    if (!needsEnrichment) {
      setIsHydratingDetails(false);
      return;
    }

    let cancelled = false;
    setIsHydratingDetails(true);
    const headers: Record<string, string> = {};
    if (tmdbKey) headers['x-tmdb-key'] = tmdbKey;
    fetch(
      `/api/movies/${initialMovie.id}?region=${encodeURIComponent(region)}&title=${encodeURIComponent(initialMovie.title)}`,
      { headers }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.movie) {
          setMovie((prev) => ({
            ...prev,
            ...data.movie,
            synopsis: data.movie.synopsis || prev.synopsis,
          }));
        }
      })
      .catch(() => {
        // Keep base movie data if detail hydration fails
      })
      .finally(() => {
        if (!cancelled) setIsHydratingDetails(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialMovie, region, tmdbKey]);

  const inWatchlist = isInWatchlist(movie.id);
  const userRating = ratings[movie.id] || 0;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const handleShare = () => {
    const url = `${window.location.origin}/movie/${movie.id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      showToast('Movie link copied to clipboard.', 'success');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 modal-backdrop animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-content rounded-3xl overflow-hidden w-full max-w-4xl max-h-[92vh] flex flex-col border border-white/12 shadow-card-hover bg-cine-bg-secondary">
        {/* Stage / Video Player */}
        <div className="relative aspect-video sm:h-80 w-full flex-shrink-0 bg-cine-surface overflow-hidden">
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
              <div className="absolute top-4 left-4 right-16 z-20 flex items-center justify-between pointer-events-none">
                <button
                  type="button"
                  onClick={() => setIsPlayingTrailer(false)}
                  className="pointer-events-auto px-3 py-1.5 rounded-xl glass-dark text-xs font-display font-semibold text-cine-foreground hover:bg-white/15 transition-colors"
                >
                  ← Back to Overview
                </button>
                <a
                  href={directUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto px-3 py-1.5 rounded-xl glass-dark text-xs font-display font-semibold text-white hover:bg-white/15 transition-colors inline-flex items-center gap-1"
                >
                  <span>YouTube</span>
                  <ArrowUpRightIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="absolute inset-0 z-0 pointer-events-none">
                <AppImage
                  src={movie.backdrop || movie.poster}
                  alt={`${movie.title} backdrop`}
                  fill
                  className="object-cover scale-105 blur-[3px] opacity-55"
                  priority
                />
              </div>
              <div className="absolute inset-0 z-[1] bg-gradient-to-t from-cine-bg-secondary via-cine-bg-secondary/50 to-transparent pointer-events-none" />
              <div className="absolute inset-0 z-[1] bg-gradient-to-r from-cine-bg-secondary/90 via-transparent to-transparent pointer-events-none" />

              <div className="relative z-10 h-full flex items-end p-5 sm:p-8 gap-5">
                <div className="hidden sm:block relative w-28 aspect-[2/3] rounded-xl overflow-hidden border border-white/15 shadow-card flex-shrink-0">
                  <AppImage
                    src={movie.poster}
                    alt={`${movie.title} poster`}
                    fill
                    className="object-cover"
                    sizes="120px"
                    priority
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-black/50 border border-white/10 text-cine-foreground/85 font-body">
                      {movie.year}
                    </span>
                    {movie.runtime && (
                      <span className="text-xs px-2.5 py-0.5 rounded-md bg-black/50 border border-white/10 text-cine-foreground/85 font-body">
                        {movie.runtime}
                      </span>
                    )}
                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-cine-primary/15 border border-cine-primary/30 text-cine-primary font-semibold font-body">
                      {movie.genres.join(' · ')}
                    </span>
                  </div>

                  <h2
                    id="modal-title"
                    className="font-display font-extrabold text-2xl sm:text-3xl text-cine-foreground tracking-tight line-clamp-2"
                  >
                    {movie.title}
                  </h2>
                  {movie.tagline && (
                    <p className="font-editorial italic text-sm sm:text-base text-cine-primary/90 mt-1 line-clamp-1">
                      &ldquo;{movie.tagline}&rdquo;
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsPlayingTrailer(true)}
                  className="btn-accent px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-2 flex-shrink-0"
                  aria-label={`Play trailer for ${movie.title}`}
                >
                  <PlayIcon className="w-4 h-4 fill-current" />
                  <span className="hidden sm:inline">Play Trailer</span>
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full glass-dark flex items-center justify-center hover:bg-white/15 transition-colors text-cine-foreground"
            aria-label="Close modal"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Stream Notice */}
        {isPlayingTrailer && (
          <div className="px-5 py-2.5 bg-cine-bg border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-cine-muted font-body">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Official Cinema Stream HD</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Restricted by browser or region?</span>
              <a
                href={directUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cine-primary hover:underline font-display font-semibold inline-flex items-center gap-1"
              >
                <span>Open on YouTube</span>
                <ArrowUpRightIcon className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleWatchlist(movie)}
                className={`px-4 py-2.5 rounded-xl text-xs font-display font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                  inWatchlist ? 'bg-cine-primary border-cine-primary text-cine-bg' : 'btn-ghost'
                }`}
              >
                {inWatchlist ? (
                  <BookmarkSolidIcon className="w-4 h-4" />
                ) : (
                  <BookmarkIcon className="w-4 h-4" />
                )}
                <span>{inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="btn-ghost px-3.5 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5"
                title="Share Movie Link"
                aria-label="Share movie link"
              >
                <ShareIcon className="w-4 h-4" />
                <span>Share</span>
              </button>
            </div>

            <Link
              href={`/movie/${movie.id}`}
              onClick={onClose}
              className="text-xs font-display font-semibold text-cine-primary hover:underline underline-offset-4"
            >
              Open Full Film Page →
            </Link>
          </div>

          {/* Ratings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-cine-surface/80 border border-white/[0.08] p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-body font-bold uppercase tracking-widest text-cine-muted mb-1">
                  IMDb / Audience Score
                </p>
                <div className="flex items-baseline gap-1.5">
                  {movie.rating > 0 ? (
                    <>
                      <span className="font-display font-extrabold text-2xl text-cine-gold tabular-nums">
                        {movie.rating.toFixed(1)}
                      </span>
                      <span className="text-xs text-cine-muted">/ 10</span>
                    </>
                  ) : (
                    <span className="font-display font-bold text-lg text-cine-primary">
                      Awaiting Release
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <StarIcon
                    key={i}
                    className={`w-4 h-4 ${
                      movie.rating > 0 && i < Math.round(movie.rating / 2)
                        ? 'text-cine-gold'
                        : 'text-cine-gold/20'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-cine-surface/80 border border-white/[0.08] p-4">
              <p className="text-[10px] font-body font-bold uppercase tracking-widest text-cine-muted mb-2 flex justify-between">
                <span>Your Rating</span>
                <span className="text-cine-primary">
                  {userRating > 0 ? `${userRating} / 10` : 'Not rated yet'}
                </span>
              </p>
              <div className="flex items-center gap-1">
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
                      className="p-0.5 hover:scale-110 transition-transform"
                      aria-label={`Rate ${star} out of 10`}
                    >
                      <StarIcon
                        className={`w-4 h-4 transition-colors ${
                          active ? 'text-cine-gold' : 'text-white/15'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Storyline */}
          <div>
            <h3 className="section-label mb-2">Storyline</h3>
            <p className="text-cine-foreground/85 font-body text-sm sm:text-base leading-relaxed">
              {movie.synopsis || 'No synopsis is currently available for this title.'}
            </p>
          </div>

          {/* Cast */}
          <div>
            <h3 className="section-label mb-3">Featured Cast</h3>
            {isHydratingDetails && movie.cast.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-14 rounded-xl bg-cine-surface/60 border border-white/[0.06] shimmer"
                  />
                ))}
              </div>
            ) : movie.cast.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {movie.cast.slice(0, 9).map((actor) => (
                  <div
                    key={actor.name}
                    className="flex items-center gap-3 rounded-xl bg-cine-surface/75 px-3 py-2.5 border border-white/[0.08]"
                  >
                    <CastAvatar
                      name={actor.name}
                      photo={actor.photo}
                      size={40}
                      className="w-10 h-10"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-display font-semibold text-cine-foreground truncate">
                        {actor.name}
                      </p>
                      {actor.role && (
                        <p className="text-[11px] text-cine-muted font-body truncate">
                          {actor.role}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-cine-muted font-body">
                Cast credits are not yet published for this release.
              </p>
            )}
          </div>

          {/* Production Info */}
          <div className={`grid grid-cols-1 ${movie.director ? 'sm:grid-cols-2' : ''} gap-4`}>
            <div className="rounded-xl bg-cine-surface/75 p-3.5 border border-white/[0.08]">
              <p className="text-[10px] font-body font-bold uppercase tracking-[0.15em] text-cine-muted mb-1">
                Release Date
              </p>
              <p className="text-sm font-display font-semibold text-cine-foreground">
                {movie.releaseDate || 'TBA'}
              </p>
            </div>
            {movie.director && (
              <div className="rounded-xl bg-cine-surface/75 p-3.5 border border-white/[0.08]">
                <p className="text-[10px] font-body font-bold uppercase tracking-[0.15em] text-cine-muted mb-1">
                  Director
                </p>
                <p className="text-sm font-display font-semibold text-cine-foreground">
                  {movie.director}
                </p>
              </div>
            )}
          </div>

          {/* Footer CTAs */}
          <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setIsPlayingTrailer(true)}
              className="btn-accent inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs"
            >
              <PlayIcon className="w-4 h-4 fill-current" />
              <span>{isPlayingTrailer ? 'Restart Trailer' : 'Watch Trailer'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-display font-semibold text-cine-muted hover:text-cine-foreground transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
