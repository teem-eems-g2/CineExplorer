'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRightIcon, BookmarkIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import { useWatchlist } from '@/context/WatchlistContext';
import { useTrailer } from '@/hooks/useTrailer';

export default function TrailerModal() {
  const { activeTrailerMovie, closeTrailer, isInWatchlist, toggleWatchlist } = useWatchlist();
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const {
    embedUrl,
    directUrl,
    isLoading: isResolvingTrailer,
  } = useTrailer(activeTrailerMovie, true);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTrailer();
    };
    if (activeTrailerMovie) {
      setIframeLoaded(false);
      document.addEventListener('keydown', handleKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [activeTrailerMovie, closeTrailer]);

  if (!activeTrailerMovie) return null;

  const inWatchlist = isInWatchlist(activeTrailerMovie.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 modal-backdrop animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Official Trailer - ${activeTrailerMovie.title}`}
      onClick={(e) => e.target === e.currentTarget && closeTrailer()}
    >
      <div className="modal-content w-full max-w-5xl rounded-3xl overflow-hidden border border-white/12 shadow-card-hover flex flex-col max-h-[95vh] bg-cine-bg-secondary">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5 border-b border-white/[0.08] bg-cine-bg">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-base sm:text-lg text-cine-foreground tracking-tight truncate">
              {activeTrailerMovie.title}{' '}
              <span className="text-xs font-normal text-cine-muted font-body">
                ({activeTrailerMovie.year})
              </span>
            </h3>
            <p className="text-[11px] text-cine-muted font-body">Official Cinema Trailer HD</p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href={directUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1"
              title="Open directly on YouTube"
            >
              <span className="hidden sm:inline">YouTube</span>
              <span className="sm:hidden">YT</span>
              <ArrowUpRightIcon className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => toggleWatchlist(activeTrailerMovie)}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                inWatchlist ? 'bg-cine-primary border-cine-primary text-cine-bg' : 'btn-ghost'
              }`}
            >
              {inWatchlist ? (
                <BookmarkSolidIcon className="w-3.5 h-3.5" />
              ) : (
                <BookmarkIcon className="w-3.5 h-3.5" />
              )}
              <span>{inWatchlist ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={closeTrailer}
              className="w-8 h-8 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center hover:bg-white/15 transition-colors text-cine-foreground"
              aria-label="Close trailer"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 16:9 Player */}
        <div className="relative w-full aspect-video bg-black flex items-center justify-center">
          {(isResolvingTrailer || !iframeLoaded) && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-10">
              <div className="flex flex-col items-center gap-3">
                <div className="w-9 h-9 border-2 border-cine-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-cine-muted font-display tracking-wider uppercase">
                  {isResolvingTrailer
                    ? `Connecting stream for ${activeTrailerMovie.title}...`
                    : 'Loading cinema stream...'}
                </p>
              </div>
            </div>
          )}
          {embedUrl && (
            <iframe
              key={embedUrl}
              src={embedUrl}
              title={`${activeTrailerMovie.title} official trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setIframeLoaded(true)}
              className="w-full h-full border-0 relative z-20"
            />
          )}
        </div>

        {/* Fallback Notice */}
        <div className="px-5 py-2.5 bg-cine-bg border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-cine-muted font-body">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>High Definition Cinema Stream</span>
          </div>
          <div className="flex items-center gap-2">
            <span>Blocked by browser or region?</span>
            <a
              href={directUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cine-primary hover:underline font-display font-semibold inline-flex items-center gap-1"
            >
              <span>Open directly on YouTube</span>
              <ArrowUpRightIcon className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Footer Info */}
        <div className="p-4 sm:p-6 bg-cine-bg-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/[0.08]">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-cine-gold/15 text-cine-gold font-display font-bold">
                <StarIcon className="w-3 h-3" />
                {activeTrailerMovie.rating.toFixed(1)}
              </span>
              <span className="text-xs text-cine-muted font-body">
                {activeTrailerMovie.runtime}
              </span>
              <span className="text-cine-muted text-xs">·</span>
              <span className="text-xs text-cine-muted font-body">
                Directed by {activeTrailerMovie.director}
              </span>
            </div>
            <p className="text-xs text-cine-foreground/75 font-body line-clamp-2">
              {activeTrailerMovie.synopsis}
            </p>
          </div>

          <Link
            href={`/movie/${activeTrailerMovie.id}`}
            onClick={closeTrailer}
            className="btn-primary px-5 py-2.5 rounded-xl text-xs whitespace-nowrap self-start sm:self-auto"
          >
            Full Film Details →
          </Link>
        </div>
      </div>
    </div>
  );
}
