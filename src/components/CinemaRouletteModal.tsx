'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  BookmarkIcon,
  FilmIcon,
  PlayIcon,
  SparklesIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import { allMovies, type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import { cinemaAudio } from '@/lib/cinemaAudio';
import { deduplicateMovies } from '@/lib/movieCatalog';

interface CinemaRouletteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CinemaRouletteModal({ isOpen, onClose }: CinemaRouletteModalProps) {
  const { openTrailer, isInWatchlist, toggleWatchlist, categoryFeeds } = useWatchlist();
  const reelMovies = useMemo(() => {
    const liveMovies = Object.values(categoryFeeds).flatMap((f) =>
      f.source !== 'curated_offline' ? f.movies : []
    );
    const dedupedLive = deduplicateMovies(liveMovies);
    return dedupedLive.length >= 8
      ? dedupedLive
      : deduplicateMovies([...dedupedLive, ...allMovies]);
  }, [categoryFeeds]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isOpen && reelMovies.length > 0) {
      const rand = Math.floor(Math.random() * reelMovies.length);
      setCurrentIndex(rand);
      setSelectedMovie(reelMovies[rand]);
      setIsSpinning(false);
    }
  }, [isOpen, reelMovies]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  const spin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setSelectedMovie(null);

    let speed = 60;
    let iterations = 0;
    const maxIterations = 24 + Math.floor(Math.random() * 8);
    let currentIdx = currentIndex;

    const tick = () => {
      iterations++;
      currentIdx = (currentIdx + 1) % reelMovies.length;
      setCurrentIndex(currentIdx);
      cinemaAudio.playTick();

      if (iterations >= maxIterations) {
        setIsSpinning(false);
        const winner = reelMovies[currentIdx];
        setSelectedMovie(winner);
        cinemaAudio.playFanfare();
      } else {
        if (iterations > maxIterations - 10) {
          speed += 28;
        } else if (iterations > maxIterations - 5) {
          speed += 45;
        }
        spinTimerRef.current = setTimeout(tick, speed);
      }
    };

    spinTimerRef.current = setTimeout(tick, speed);
  };

  if (!isOpen) return null;

  const currentDisplayMovie = reelMovies[currentIndex % reelMovies.length] || allMovies[0];
  const inWatchlist = selectedMovie ? isInWatchlist(selectedMovie.id) : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Cinema Roulette"
      onClick={onClose}
    >
      <div
        className="modal-content relative w-full max-w-2xl bg-cine-bg-secondary border border-white/12 rounded-3xl p-6 sm:p-9 shadow-card-hover overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/[0.05] border border-white/10 hover:bg-white/15 text-cine-foreground/80 hover:text-cine-foreground flex items-center justify-center transition-colors z-20"
          aria-label="Close Cinema Roulette"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cine-primary/10 border border-cine-primary/25 text-[11px] font-display font-bold text-cine-primary uppercase tracking-widest mb-3">
            <FilmIcon className="w-3.5 h-3.5" />
            <span>The Curator&apos;s Reel</span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-cine-foreground tracking-tight">
            Cinema Roulette
          </h2>
          <p className="text-xs sm:text-sm text-cine-muted font-body mt-1.5 max-w-md mx-auto">
            Undecided on tonight&apos;s screening? Spin the archive reel for a curated pick.
          </p>
        </div>

        {/* Film Reel Display */}
        <div className="relative mb-7 rounded-2xl overflow-hidden border border-white/10 bg-cine-bg">
          <div className="h-3.5 bg-cine-surface flex items-center justify-around px-3 border-b border-white/[0.08]">
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} className="w-2.5 h-1.5 bg-white/15 rounded-sm" />
            ))}
          </div>

          <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5 relative">
            <div className="relative w-36 sm:w-40 aspect-[2/3] rounded-xl overflow-hidden border border-white/15 shadow-card flex-shrink-0">
              <AppImage
                src={currentDisplayMovie.poster}
                alt={currentDisplayMovie.title}
                fill
                className="object-cover"
                sizes="160px"
              />
            </div>

            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
                {currentDisplayMovie.rating > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-display font-bold bg-cine-gold/15 text-cine-gold border border-cine-gold/30">
                    <StarIcon className="w-3 h-3" />
                    {currentDisplayMovie.rating.toFixed(1)}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[11px] font-display font-semibold bg-cine-primary/15 text-cine-primary border border-cine-primary/30">
                    Preview
                  </span>
                )}
                <span className="text-xs text-cine-muted font-body">
                  {currentDisplayMovie.year}
                  {currentDisplayMovie.runtime ? ` · ${currentDisplayMovie.runtime}` : ''}
                </span>
              </div>

              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-cine-foreground mb-1.5 leading-tight">
                {currentDisplayMovie.title}
              </h3>

              {currentDisplayMovie.tagline && (
                <p className="font-editorial italic text-sm text-cine-primary/90 mb-2.5">
                  &ldquo;{currentDisplayMovie.tagline}&rdquo;
                </p>
              )}

              <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 mb-3">
                {currentDisplayMovie.genres.map((g) => (
                  <span
                    key={g}
                    className="text-[11px] font-body px-2 py-0.5 rounded-md bg-white/[0.06] text-cine-foreground/80 border border-white/[0.06]"
                  >
                    {g}
                  </span>
                ))}
              </div>

              <p className="text-xs text-cine-muted font-body line-clamp-3 leading-relaxed">
                {currentDisplayMovie.synopsis}
              </p>
            </div>
          </div>

          <div className="h-3.5 bg-cine-surface flex items-center justify-around px-3 border-t border-white/[0.08]">
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} className="w-2.5 h-1.5 bg-white/15 rounded-sm" />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={spin}
            disabled={isSpinning}
            className={`w-full sm:w-auto px-6 py-3 rounded-xl font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all ${
              isSpinning ? 'bg-white/10 text-cine-muted cursor-not-allowed' : 'btn-primary'
            }`}
          >
            <SparklesIcon className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
            <span>{isSpinning ? 'Projecting...' : 'Spin the Reel'}</span>
          </button>

          {selectedMovie && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openTrailer(selectedMovie);
                }}
                className="w-full sm:w-auto btn-accent px-5 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center justify-center gap-1.5"
              >
                <PlayIcon className="w-4 h-4 fill-current" />
                <span>Watch Trailer</span>
              </button>

              <Link
                href={`/movie/${selectedMovie.id}`}
                onClick={onClose}
                className="w-full sm:w-auto btn-ghost px-4 py-3 rounded-xl text-xs sm:text-sm text-center"
              >
                Details
              </Link>

              <button
                type="button"
                onClick={() => toggleWatchlist(selectedMovie)}
                className={`w-full sm:w-auto px-4 py-3 rounded-xl border transition-colors inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-display font-semibold ${
                  inWatchlist ? 'bg-cine-primary border-cine-primary text-cine-bg' : 'btn-ghost'
                }`}
              >
                {inWatchlist ? (
                  <BookmarkSolidIcon className="w-4 h-4" />
                ) : (
                  <BookmarkIcon className="w-4 h-4" />
                )}
                <span>{inWatchlist ? 'Saved' : 'Save'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
