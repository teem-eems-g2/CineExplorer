'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { BookmarkIcon, PlayIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import { useWatchlist } from '@/context/WatchlistContext';
import { type Movie } from '@/data/Movies';

interface WatchlistDrawerProps {
  onSelectMovie?: (movie: Movie) => void;
}

export default function WatchlistDrawer({ onSelectMovie }: WatchlistDrawerProps) {
  const {
    watchlist,
    isWatchlistOpen,
    closeWatchlist,
    removeFromWatchlist,
    clearWatchlist,
    openTrailer,
  } = useWatchlist();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeWatchlist();
    };
    if (isWatchlistOpen) {
      document.addEventListener('keydown', handleKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isWatchlistOpen, closeWatchlist]);

  if (!isWatchlistOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Your Watchlist"
      onClick={(e) => e.target === e.currentTarget && closeWatchlist()}
    >
      <div className="w-full max-w-md h-full bg-cine-bg-secondary border-l border-white/10 shadow-card-hover flex flex-col animate-slide-left p-6 sm:p-7 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-5 border-b border-white/[0.08]">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-cine-foreground tracking-tight">
                My Watchlist
              </h2>
              <span className="text-xs font-display font-bold px-2 py-0.5 rounded-full bg-cine-primary text-cine-bg tabular-nums">
                {watchlist.length}
              </span>
            </div>
            <p className="text-xs text-cine-muted font-body mt-1">
              Saved films queued for your next screening
            </p>
          </div>

          <button
            type="button"
            onClick={closeWatchlist}
            className="w-9 h-9 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center hover:bg-white/15 transition-colors text-cine-foreground/80 hover:text-cine-foreground"
            aria-label="Close watchlist"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
          {watchlist.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="w-14 h-14 rounded-2xl bg-cine-surface border border-white/10 flex items-center justify-center mb-4 text-cine-primary">
                <BookmarkIcon className="w-7 h-7" />
              </div>
              <h3 className="font-display font-bold text-lg text-cine-foreground mb-1.5">
                Your watchlist is empty
              </h3>
              <p className="text-xs text-cine-muted font-body leading-relaxed max-w-xs mb-6">
                Bookmark any film while browsing to keep track of what you want to watch next.
              </p>
              <a
                href="/home#trending"
                onClick={closeWatchlist}
                className="btn-primary px-6 py-2.5 rounded-xl text-xs"
              >
                Explore Trending
              </a>
            </div>
          ) : (
            watchlist.map((movie) => (
              <div
                key={movie.id}
                className="group relative flex items-center gap-3.5 rounded-2xl bg-cine-surface/80 p-3 border border-white/[0.08] hover:border-cine-primary/30 transition-colors"
              >
                <Link
                  href={`/movie/${movie.id}`}
                  onClick={() => {
                    closeWatchlist();
                    if (onSelectMovie) onSelectMovie(movie);
                  }}
                  className="relative w-14 aspect-[2/3] rounded-lg overflow-hidden flex-shrink-0 border border-white/10"
                >
                  <AppImage
                    src={movie.poster}
                    alt={movie.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="64px"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    href={`/movie/${movie.id}`}
                    onClick={() => {
                      closeWatchlist();
                      if (onSelectMovie) onSelectMovie(movie);
                    }}
                    className="font-display font-bold text-sm text-cine-foreground truncate hover:text-cine-primary block transition-colors"
                  >
                    {movie.title}
                  </Link>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[11px] text-cine-muted font-body">{movie.year}</span>
                    <span className="text-cine-muted text-[10px]">·</span>
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-display font-bold text-cine-gold">
                      <StarIcon className="w-3 h-3" />
                      {movie.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-[11px] text-cine-muted font-body truncate mt-0.5">
                    {movie.genres.slice(0, 2).join(', ')}
                  </p>

                  <div className="flex items-center gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        closeWatchlist();
                        openTrailer(movie);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-display font-semibold px-2.5 py-1 rounded-lg bg-cine-accent/20 text-cine-accent border border-cine-accent/35 hover:bg-cine-accent hover:text-white transition-colors"
                    >
                      <PlayIcon className="w-3 h-3 fill-current" />
                      <span>Trailer</span>
                    </button>

                    <Link
                      href={`/movie/${movie.id}`}
                      onClick={closeWatchlist}
                      className="text-[11px] font-body text-cine-muted hover:text-cine-foreground px-2 py-1 rounded-lg hover:bg-white/[0.05] transition-colors"
                    >
                      Details
                    </Link>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromWatchlist(movie.id)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-cine-muted hover:text-cine-accent hover:bg-white/[0.05] transition-colors flex-shrink-0"
                  aria-label={`Remove ${movie.title} from watchlist`}
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {watchlist.length > 0 && (
          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
            <button
              type="button"
              onClick={clearWatchlist}
              className="text-xs text-cine-muted hover:text-cine-accent transition-colors font-body"
            >
              Clear All ({watchlist.length})
            </button>
            <button
              type="button"
              onClick={closeWatchlist}
              className="btn-ghost px-5 py-2 rounded-xl text-xs"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
