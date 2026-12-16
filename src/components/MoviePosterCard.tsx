'use client';

import React from 'react';
import Link from 'next/link';
import { BookmarkIcon, PlayIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import { type Movie } from '@/data/Movies';
import { getBrowserTimeZone, isMovieUpcoming } from '@/lib/movieCatalog';

interface MoviePosterCardProps {
  movie: Movie;
  rank?: number;
  eyebrow?: string;
  metaBadge?: string;
  href?: string;
  onClick?: () => void;
  onPlayTrailer?: () => void;
  isInWatchlist?: boolean;
  onToggleWatchlist?: () => void;
  sizes?: string;
  loading?: 'lazy' | 'eager';
  region?: string;
}

export default function MoviePosterCard({
  movie,
  rank,
  eyebrow,
  metaBadge,
  href,
  onClick,
  onPlayTrailer,
  isInWatchlist = false,
  onToggleWatchlist,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px',
  loading = 'lazy',
  region,
}: MoviePosterCardProps) {
  const upcoming = isMovieUpcoming(movie, new Date(), getBrowserTimeZone(), region);
  const hasRating = movie.rating > 0;

  const cardInner = (
    <>
      <AppImage
        src={movie.poster}
        alt={`${movie.title} poster`}
        fill
        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        sizes={sizes}
        loading={loading}
      />

      {/* Bottom Scrim */}
      <div className="absolute inset-0 bg-card-gradient z-[5] pointer-events-none" />

      {/* Top Left Badge (Rank or Genre Eyebrow) */}
      {(rank !== undefined || eyebrow) && (
        <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none">
          {rank !== undefined ? (
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-cine-bg/85 backdrop-blur-md border border-cine-primary/35 font-display font-bold text-[11px] text-cine-primary tabular-nums">
              #{rank}
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-cine-bg/80 backdrop-blur-md border border-white/10 font-body font-semibold text-[10px] uppercase tracking-wider text-cine-foreground/85">
              {eyebrow}
            </span>
          )}
        </div>
      )}

      {/* Top Right Rating / Status & Watchlist */}
      <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
        {onToggleWatchlist && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleWatchlist();
            }}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors border ${
              isInWatchlist
                ? 'bg-cine-primary border-cine-primary text-cine-bg'
                : 'bg-cine-bg/80 border-white/12 text-cine-foreground/80 hover:text-cine-foreground hover:border-white/30'
            }`}
            aria-label={
              isInWatchlist
                ? `Remove ${movie.title} from Watchlist`
                : `Add ${movie.title} to Watchlist`
            }
          >
            {isInWatchlist ? (
              <BookmarkSolidIcon className="w-3.5 h-3.5" />
            ) : (
              <BookmarkIcon className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {hasRating ? (
          <div className="rating-badge rounded-md px-1.5 py-0.5 inline-flex items-center gap-1 text-[11px] tabular-nums">
            <StarIcon className="w-3 h-3 text-cine-gold" />
            <span>{movie.rating.toFixed(1)}</span>
          </div>
        ) : (
          <div className="rounded-md px-2 py-0.5 bg-cine-bg/85 backdrop-blur-md border border-cine-primary/30 text-cine-primary font-display font-semibold text-[10px] uppercase tracking-wider">
            Preview
          </div>
        )}
      </div>

      {/* Hover Trailer Button */}
      {onPlayTrailer && (
        <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 pointer-events-none">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPlayTrailer();
            }}
            className="pointer-events-auto w-11 h-11 rounded-full bg-cine-accent/95 text-white flex items-center justify-center shadow-glow-accent hover:scale-105 transition-transform"
            aria-label={`Play ${movie.title} trailer`}
          >
            <PlayIcon className="w-5 h-5 ml-0.5 fill-current" />
          </button>
        </div>
      )}

      {/* Bottom Title, Year & Contextual Date/Vote Metadata */}
      <div className="absolute bottom-0 left-0 right-0 z-10 p-3">
        <p className="font-display font-bold text-sm text-cine-foreground line-clamp-2 leading-snug mb-1">
          {movie.title}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-cine-foreground/65 font-body tabular-nums">
            {movie.year}
          </span>
          {metaBadge && (
            <span className="text-[10px] font-body font-medium px-1.5 py-0.5 rounded bg-white/[0.08] text-cine-foreground/85 border border-white/10">
              {metaBadge}
            </span>
          )}
          {!metaBadge && upcoming && (
            <span className="text-[9px] font-display font-bold uppercase px-1.5 py-0.5 rounded bg-cine-primary/15 text-cine-primary border border-cine-primary/30 tracking-wider">
              Coming Soon
            </span>
          )}
        </div>
      </div>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="movie-card poster-ratio w-full block group relative"
        aria-label={`View details for ${movie.title}`}
      >
        {cardInner}
      </Link>
    );
  }

  return (
    <div
      className="movie-card poster-ratio w-full group relative"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label={`View details for ${movie.title}`}
    >
      {cardInner}
    </div>
  );
}
