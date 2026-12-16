'use client';

import React, { useState } from 'react';
import { BookmarkIcon, ClockIcon, PlayIcon, TicketIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import { allMovies, type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';
import MovieModal from './MovieModal';

interface DoubleFeaturePair {
  id: string;
  marqueeTitle: string;
  tagline: string;
  themeNotes: string;
  runtimeTotal: string;
  film1Title: string;
  film2Title: string;
  bridgeReason: string;
}

const DOUBLE_FEATURES: DoubleFeaturePair[] = [
  {
    id: 'desert-stars',
    marqueeTitle: 'The Desert & The Stars',
    tagline: 'From the Spice Sands of Arrakis to the Event Horizon of Gargantua.',
    themeNotes: 'Grand-scale sci-fi in sight, sound, and human devotion.',
    runtimeTotal: '5h 32m total runtime',
    film1Title: 'Dune: Part Two',
    film2Title: 'Interstellar',
    bridgeReason:
      'Both films redefine modern sci-fi scale through monumental Hans Zimmer scores and deeply human emotional anchors.',
  },
  {
    id: 'chaos-empire',
    marqueeTitle: 'Arena & Gotham',
    tagline: 'When institutions fracture, resolve is tested in fire.',
    themeNotes: 'Colosseum spectacle paired with Gotham’s moral abyss.',
    runtimeTotal: '5h 00m total runtime',
    film1Title: 'Gladiator II',
    film2Title: 'The Dark Knight',
    bridgeReason:
      'Two portraits of crumbling empires where protagonists confront charismatic forces intent on disorder.',
  },
  {
    id: 'barbenheimer',
    marqueeTitle: 'The Barbenheimer Paradox',
    tagline: 'Existential reckoning in neon pink alongside the dawn of the atomic age.',
    themeNotes: 'The defining theatrical cultural pairing of its era.',
    runtimeTotal: '4h 54m total runtime',
    film1Title: 'Barbie',
    film2Title: 'Oppenheimer',
    bridgeReason:
      'Both examine what unfolds when a creation outgrows its maker and reshapes the world around it.',
  },
  {
    id: 'perfection-madness',
    marqueeTitle: 'The Price of Immortality',
    tagline: 'When the hunger to be remembered demands everything.',
    themeNotes: 'Relentless obsession across music and identity.',
    runtimeTotal: '4h 07m total runtime',
    film1Title: 'Whiplash',
    film2Title: 'The Substance',
    bridgeReason:
      'Two razor-sharp allegories exploring how an uncompromising pursuit of perfection consumes the self.',
  },
];

const FAMOUS_QUOTES = [
  { quote: 'What we do in life echoes in eternity.', film: 'Gladiator II' },
  { quote: 'Your mind is the scene of the crime.', film: 'Inception' },
  { quote: 'Love is the one thing that transcends time and space.', film: 'Interstellar' },
  { quote: 'Why so serious?', film: 'The Dark Knight' },
  { quote: 'In space no one can hear you scream.', film: 'Alien: Romulus' },
  { quote: 'Long live the fighters.', film: 'Dune: Part Two' },
  { quote: 'There are no two words in English more harmful than "good job".', film: 'Whiplash' },
];

function DoubleBillFilmCard({
  movie,
  partLabel,
  onWatchTrailer,
  onShowDetails,
  inWatchlist,
  onToggleWatchlist,
}: {
  movie: Movie;
  partLabel: string;
  onWatchTrailer: () => void;
  onShowDetails: () => void;
  inWatchlist: boolean;
  onToggleWatchlist: () => void;
}) {
  return (
    <div className="lg:col-span-5 rounded-2xl bg-cine-bg/80 border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 group">
      <div
        onClick={onShowDetails}
        className="relative w-32 sm:w-36 mx-auto sm:mx-0 aspect-[2/3] rounded-xl overflow-hidden flex-shrink-0 cursor-pointer border border-white/10"
      >
        <AppImage
          src={movie.poster}
          alt={movie.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="150px"
          loading="lazy"
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] font-display font-bold uppercase text-cine-primary tracking-[0.16em]">
              {partLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-cine-gold font-display font-bold">
              <StarIcon className="w-3 h-3" />
              {movie.rating.toFixed(1)}
            </span>
          </div>

          <h4 className="font-display font-bold text-lg text-cine-foreground mb-1 line-clamp-1">
            {movie.title}
          </h4>
          <p className="text-xs text-cine-muted font-body mb-2.5">
            {movie.year}
            {movie.runtime ? ` · ${movie.runtime}` : ''}
            {movie.director ? ` · ${movie.director}` : ''}
          </p>
          <p className="text-xs text-cine-foreground/70 font-body line-clamp-3 leading-relaxed mb-4">
            {movie.synopsis}
          </p>
        </div>

        <div className="flex items-center gap-2 pt-3 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onWatchTrailer}
            className="btn-accent flex-1 py-2 px-3 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <PlayIcon className="w-3.5 h-3.5" />
            <span>Trailer</span>
          </button>
          <button
            type="button"
            onClick={onShowDetails}
            className="btn-ghost px-3 py-2 rounded-lg text-xs whitespace-nowrap"
          >
            Details
          </button>
          <button
            type="button"
            onClick={onToggleWatchlist}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors flex-shrink-0 ${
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
}

export default function DoubleFeatureSection() {
  const [activePairId, setActivePairId] = useState<string>('desert-stars');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const { openTrailer, isInWatchlist, toggleWatchlist } = useWatchlist();

  const currentPair = DOUBLE_FEATURES.find((p) => p.id === activePairId) || DOUBLE_FEATURES[0];

  const movie1 = allMovies.find(
    (m) => m.title.toLowerCase() === currentPair.film1Title.toLowerCase()
  );
  const movie2 = allMovies.find(
    (m) => m.title.toLowerCase() === currentPair.film2Title.toLowerCase()
  );

  return (
    <>
      <section
        id="double-feature"
        className="py-20 sm:py-24 bg-cine-bg relative overflow-hidden border-t border-white/[0.06]"
        aria-labelledby="double-feature-heading"
      >
        {/* Editorial Quotes Ribbon */}
        <div className="relative mb-16 py-3 border-y border-white/[0.07] overflow-hidden bg-cine-bg-secondary/70">
          <div className="flex gap-12 whitespace-nowrap animate-marquee motion-reduce:animate-none">
            {FAMOUS_QUOTES.concat(FAMOUS_QUOTES).map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-xs sm:text-sm">
                <span className="font-editorial italic text-cine-primary">
                  &ldquo;{item.quote}&rdquo;
                </span>
                <span className="text-cine-muted font-body">— {item.film}</span>
                <span className="text-white/15">·</span>
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-2.5">
              <TicketIcon className="w-4 h-4 text-cine-primary" />
              <p className="section-label">Curator&apos;s Marquee</p>
            </div>
            <h2
              id="double-feature-heading"
              className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-cine-foreground tracking-tight"
            >
              The Double Feature
            </h2>
            <p className="text-cine-muted font-body text-sm sm:text-base mt-2 max-w-xl">
              Two complementary films paired in conversation for a cohesive evening screening.
            </p>
          </div>

          {/* Balanced 4-column Program Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-8">
            {DOUBLE_FEATURES.map((pair, idx) => {
              const active = activePairId === pair.id;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => setActivePairId(pair.id)}
                  aria-pressed={active}
                  className={`px-4 py-3 rounded-xl text-left transition-colors border flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-cine-primary text-cine-bg border-cine-primary'
                      : 'bg-cine-surface/70 border-white/10 text-cine-foreground/75 hover:text-cine-foreground hover:border-white/25'
                  }`}
                >
                  <span className="text-xs font-display font-bold truncate">
                    {pair.marqueeTitle}
                  </span>
                  <span
                    className={`text-[10px] font-mono flex-shrink-0 ${
                      active ? 'text-cine-bg/75' : 'text-cine-muted'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Double Bill Card */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 lg:p-10">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="text-[11px] font-display font-bold uppercase tracking-[0.2em] text-cine-primary px-3 py-1 rounded-full bg-cine-primary/10 border border-cine-primary/25 inline-block mb-3">
                Evening Program
              </span>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-cine-foreground mb-2">
                {currentPair.marqueeTitle}
              </h3>
              <p className="font-editorial italic text-base sm:text-lg text-cine-primary/90 mb-3">
                &ldquo;{currentPair.tagline}&rdquo;
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-cine-muted font-body">
                <span className="inline-flex items-center gap-1">
                  <ClockIcon className="w-3.5 h-3.5 text-cine-primary" />
                  {currentPair.runtimeTotal}
                </span>
                <span>·</span>
                <span>{currentPair.themeNotes}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-11 gap-5 items-center">
              {movie1 && (
                <DoubleBillFilmCard
                  movie={movie1}
                  partLabel="Feature One"
                  onWatchTrailer={() => openTrailer(movie1)}
                  onShowDetails={() => setSelectedMovie(movie1)}
                  inWatchlist={isInWatchlist(movie1.id)}
                  onToggleWatchlist={() => toggleWatchlist(movie1)}
                />
              )}

              <div className="lg:col-span-1 flex flex-col items-center justify-center py-1">
                <div className="w-10 h-10 rounded-full bg-cine-surface border border-cine-primary/30 flex items-center justify-center font-display font-bold text-cine-primary text-base">
                  +
                </div>
              </div>

              {movie2 && (
                <DoubleBillFilmCard
                  movie={movie2}
                  partLabel="Feature Two"
                  onWatchTrailer={() => openTrailer(movie2)}
                  onShowDetails={() => setSelectedMovie(movie2)}
                  inWatchlist={isInWatchlist(movie2.id)}
                  onToggleWatchlist={() => toggleWatchlist(movie2)}
                />
              )}
            </div>

            <div className="mt-8 p-4 sm:p-5 rounded-2xl bg-cine-bg/70 border border-white/[0.08] max-w-2xl mx-auto text-center">
              <span className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-cine-primary block mb-1">
                Programming Note
              </span>
              <p className="text-xs sm:text-sm font-body text-cine-foreground/80 leading-relaxed">
                {currentPair.bridgeReason}
              </p>
            </div>
          </div>
        </div>
      </section>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </>
  );
}
