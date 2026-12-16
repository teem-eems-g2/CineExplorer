'use client';

import React, { useState } from 'react';
import {
  BoltIcon,
  BookmarkIcon,
  GlobeAltIcon,
  HeartIcon,
  MoonIcon,
  MusicalNoteIcon,
  PlayIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import MovieModal from './MovieModal';
import { allMovies, type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import { cinemaAudio } from '@/lib/cinemaAudio';

interface MoodOption {
  id: string;
  label: string;
  shortLabel: string;
  tagline: string;
  quote: string;
  quoteAuthor: string;
  accentColor: string;
  movieTitles: string[];
  vibeNotes: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MOODS: MoodOption[] = [
  {
    id: 'cosmic',
    label: 'Mind-Bending & Cosmic',
    shortLabel: 'Cosmic',
    tagline: 'Transcend spacetime, perception, and the outer limits of existence.',
    quote: 'We used to look up at the sky and wonder at our place in the stars.',
    quoteAuthor: 'Interstellar (2014)',
    accentColor: '#A78BFA',
    movieTitles: ['Interstellar', 'Inception', 'Dune: Part Two'],
    vibeNotes: 'Best experienced in a darkened room with full dynamic sound.',
    icon: GlobeAltIcon,
  },
  {
    id: 'adrenaline',
    label: 'Pure Adrenaline & Scale',
    shortLabel: 'Adrenaline',
    tagline: 'High-octane spectacles, colossal arenas, and relentless stakes.',
    quote: 'What we do in life echoes in eternity.',
    quoteAuthor: 'Gladiator II (2024)',
    accentColor: '#E05252',
    movieTitles: ['Gladiator II', 'Deadpool & Wolverine', 'Alien: Romulus'],
    vibeNotes: 'High-tempo escapism built for maximum momentum.',
    icon: BoltIcon,
  },
  {
    id: 'poetic',
    label: 'Bittersweet & Poetic',
    shortLabel: 'Poetic',
    tagline: 'Tender glances, unspoken words, and the quiet weight of time.',
    quote: 'There is a word in Korean: In-Yun. It means providence or fate.',
    quoteAuthor: 'Past Lives (2023)',
    accentColor: '#E6C896',
    movieTitles: ['Past Lives', 'Barbie', 'Poor Things'],
    vibeNotes: 'Reflective, intimate storytelling with lasting emotional resonance.',
    icon: HeartIcon,
  },
  {
    id: 'noir',
    label: 'Dark Noir & Psychological',
    shortLabel: 'Noir',
    tagline: 'Labyrinthine mysteries, moral ambiguity, and shadowed cities.',
    quote: 'Fear is a tool. When that light hits the sky, it is not just a call. It is a warning.',
    quoteAuthor: 'The Batman (2022)',
    accentColor: '#6EE7B7',
    movieTitles: ['The Batman', 'The Dark Knight', 'The Substance'],
    vibeNotes: 'Chilling, atmospheric cinematography with razor-sharp tension.',
    icon: MoonIcon,
  },
  {
    id: 'wonder',
    label: 'Awe & Mythic Wonder',
    shortLabel: 'Wonder',
    tagline: 'Handcrafted worlds, legendary odysseys, and boundless imagination.',
    quote: 'The journey home is the ultimate battle.',
    quoteAuthor: 'The Odyssey (2026)',
    accentColor: '#7DD3FC',
    movieTitles: ['Spirited Away', 'The Odyssey', 'Superman'],
    vibeNotes: 'Evokes timeless wonder and grand theatrical imagination.',
    icon: SparklesIcon,
  },
  {
    id: 'obsession',
    label: 'Obsession & Electric Tension',
    shortLabel: 'Tension',
    tagline: 'The harrowing pursuit of greatness at the edge of breaking.',
    quote: 'There are no two words in the English language more harmful than "good job".',
    quoteAuthor: 'Whiplash (2014)',
    accentColor: '#F0B93A',
    movieTitles: ['Whiplash', 'Oppenheimer', 'Parasite'],
    vibeNotes: 'Relentless pacing anchored by award-winning performances.',
    icon: MusicalNoteIcon,
  },
];

export default function MoodMatcherSection() {
  const [selectedMoodId, setSelectedMoodId] = useState<string>('cosmic');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const { isInWatchlist, toggleWatchlist, openTrailer } = useWatchlist();

  const currentMood = MOODS.find((m) => m.id === selectedMoodId) || MOODS[0];

  let matchedMovies = currentMood.movieTitles
    .map((title) => allMovies.find((m) => m.title.toLowerCase() === title.toLowerCase()))
    .filter(Boolean) as Movie[];

  if (matchedMovies.length < 3) {
    const existingIds = new Set(matchedMovies.map((m) => m.id));
    const backfill = allMovies.filter((m) => !existingIds.has(m.id));
    matchedMovies = [...matchedMovies, ...backfill.slice(0, 3 - matchedMovies.length)];
  }

  const handleSelectMood = (id: string) => {
    cinemaAudio.playTick();
    setSelectedMoodId(id);
  };

  const handleShuffleMood = () => {
    const otherMoods = MOODS.filter((m) => m.id !== selectedMoodId);
    const random = otherMoods[Math.floor(Math.random() * otherMoods.length)];
    handleSelectMood(random.id);
  };

  return (
    <>
      <section
        id="moods"
        className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-12 bg-cine-bg-secondary border-t border-white/[0.06] overflow-hidden"
        aria-labelledby="mood-heading"
      >
        {/* Subtle mood-tinted radial ambience */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none transition-all duration-700"
          style={{
            background: `radial-gradient(ellipse 65% 45% at 50% 0%, ${currentMood.accentColor}26 0%, transparent 70%)`,
          }}
        />

        <div className="max-w-7xl mx-auto relative z-10">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="section-label mb-2.5">Curated by Atmosphere</p>
              <h2
                id="mood-heading"
                className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-cine-foreground tracking-tight"
              >
                How Do You Want to Feel?
              </h2>
              <p className="text-cine-muted font-body text-sm sm:text-base mt-2 max-w-2xl">
                Select an emotional register and explore three hand-picked films tuned to that
                atmosphere.
              </p>
            </div>

            <button
              type="button"
              onClick={handleShuffleMood}
              className="btn-ghost self-start md:self-auto px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-2 whitespace-nowrap"
              title="Pick a random emotional vibe"
            >
              <SparklesIcon className="w-4 h-4 text-cine-primary" />
              <span>Surprise Me</span>
            </button>
          </div>

          {/* Mood Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
            {MOODS.map((mood) => {
              const isSelected = mood.id === selectedMoodId;
              const MoodIcon = mood.icon;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => handleSelectMood(mood.id)}
                  aria-pressed={isSelected}
                  className={`relative p-4 rounded-xl text-left transition-all duration-200 flex flex-col justify-between gap-3 border ${
                    isSelected
                      ? 'bg-cine-surface border-white/25 shadow-card'
                      : 'bg-cine-bg/60 border-white/[0.07] hover:border-white/18 hover:bg-cine-surface/60'
                  }`}
                >
                  {isSelected && (
                    <span
                      className="absolute top-0 left-3 right-3 h-[2px] rounded-full"
                      style={{ backgroundColor: mood.accentColor }}
                      aria-hidden="true"
                    />
                  )}

                  <div
                    className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center"
                    style={{ color: isSelected ? mood.accentColor : 'rgba(244,241,234,0.6)' }}
                  >
                    <MoodIcon className="w-4 h-4" />
                  </div>

                  <h3
                    className={`font-display font-bold text-xs sm:text-[13px] leading-snug ${
                      isSelected ? 'text-cine-foreground' : 'text-cine-foreground/70'
                    }`}
                  >
                    {mood.label}
                  </h3>
                </button>
              );
            })}
          </div>

          {/* Active Mood Banner */}
          <div className="rounded-2xl bg-cine-bg/75 border border-white/10 p-6 sm:p-8 mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: currentMood.accentColor }}
                  />
                  <span
                    className="text-[11px] font-display font-bold uppercase tracking-[0.18em]"
                    style={{ color: currentMood.accentColor }}
                  >
                    Selected Tone
                  </span>
                </div>

                <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-cine-foreground mb-2">
                  {currentMood.label}
                </h3>
                <p className="text-sm font-body text-cine-foreground/75 mb-4">
                  {currentMood.tagline}
                </p>

                <blockquote className="border-l-2 border-cine-primary/45 pl-4 py-0.5">
                  <p className="font-editorial italic text-base sm:text-lg text-cine-foreground/90">
                    &ldquo;{currentMood.quote}&rdquo;
                  </p>
                  <footer className="text-xs text-cine-muted font-body mt-1">
                    — {currentMood.quoteAuthor}
                  </footer>
                </blockquote>
              </div>

              <div className="lg:w-72 p-4 rounded-xl bg-cine-surface/80 border border-white/[0.08] flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[10px] font-display font-bold uppercase text-cine-muted tracking-widest block mb-1">
                    Screening Note
                  </span>
                  <p className="text-xs font-body text-cine-foreground/80 leading-relaxed">
                    {currentMood.vibeNotes}
                  </p>
                </div>
                <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs">
                  <span className="text-cine-muted font-body">Curated Selection</span>
                  <span
                    className="font-display font-bold"
                    style={{ color: currentMood.accentColor }}
                  >
                    {matchedMovies.length} Films
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Matched Film Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {matchedMovies.map((movie, index) => {
              const inWatchlist = isInWatchlist(movie.id);
              return (
                <div key={movie.id} className="glass-card rounded-2xl p-4 flex gap-4 group">
                  {/* 2:3 Portrait Poster */}
                  <div
                    onClick={() => setSelectedMovie(movie)}
                    className="relative w-24 sm:w-28 aspect-[2/3] rounded-xl overflow-hidden flex-shrink-0 cursor-pointer border border-white/10"
                  >
                    <AppImage
                      src={movie.poster}
                      alt={`${movie.title} poster`}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="120px"
                      loading="lazy"
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-cine-bg/85 border border-white/10 text-[10px] font-display font-bold text-cine-primary">
                      0{index + 1}
                    </span>
                  </div>

                  {/* Metadata */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-cine-gold">
                          <StarIcon className="w-3 h-3" />
                          {movie.rating.toFixed(1)}
                        </span>
                        <span className="text-[11px] text-cine-muted font-body">
                          {movie.year} · {movie.runtime}
                        </span>
                      </div>

                      <h4
                        onClick={() => setSelectedMovie(movie)}
                        className="font-display font-bold text-base text-cine-foreground group-hover:text-cine-primary transition-colors line-clamp-1 cursor-pointer mb-1.5"
                      >
                        {movie.title}
                      </h4>

                      <div className="flex flex-wrap gap-1 mb-2">
                        {movie.genres.slice(0, 2).map((g) => (
                          <span
                            key={g}
                            className="text-[10px] font-body px-2 py-0.5 rounded-md bg-white/[0.05] text-cine-foreground/70 border border-white/[0.06]"
                          >
                            {g}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-cine-muted font-body line-clamp-2 leading-relaxed">
                        {movie.synopsis}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-3 mt-3 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => openTrailer(movie)}
                        className="btn-accent flex-1 py-1.5 px-2.5 rounded-lg text-[11px] inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <PlayIcon className="w-3 h-3" />
                        <span>Trailer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedMovie(movie)}
                        className="btn-ghost py-1.5 px-2.5 rounded-lg text-[11px] whitespace-nowrap"
                      >
                        Details
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWatchlist(movie)}
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors flex-shrink-0 ${
                          inWatchlist
                            ? 'bg-cine-primary border-cine-primary text-cine-bg'
                            : 'bg-white/[0.04] border-white/12 text-cine-muted hover:text-cine-foreground'
                        }`}
                        aria-label={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                      >
                        {inWatchlist ? (
                          <BookmarkSolidIcon className="w-3.5 h-3.5" />
                        ) : (
                          <BookmarkIcon className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </>
  );
}
