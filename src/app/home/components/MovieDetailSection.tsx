'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookmarkIcon, CalendarIcon, PlayIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon, StarIcon } from '@heroicons/react/24/solid';
import AppImage from '@/components/ui/AppImage';
import CastAvatar from '@/components/CastAvatar';
import MovieModal from './MovieModal';
import { featuredMovie, type Movie } from '@/data/Movies';
import { useWatchlist } from '@/context/WatchlistContext';

export default function MovieDetailSection() {
  const [showModal, setShowModal] = useState(false);
  const [hydratedMovie, setHydratedMovie] = useState<Movie | null>(null);
  const { isInWatchlist, toggleWatchlist, categoryFeeds, region, tmdbKey } = useWatchlist();

  const liveCandidate = useMemo(() => {
    // Prefer a distinct standout film so Hero Slide 1 & Featured Film don't repeat identically back-to-back
    const trending =
      categoryFeeds.trending.source !== 'curated_offline' ? categoryFeeds.trending.movies : [];
    const nowPlaying =
      categoryFeeds.now_playing.source !== 'curated_offline'
        ? categoryFeeds.now_playing.movies
        : [];
    const pool = [...trending, ...nowPlaying];
    if (pool.length === 0) return null;

    const topRatedStandout = [...pool].sort(
      (a, b) => b.rating - a.rating || (b.popularity ?? 0) - (a.popularity ?? 0)
    )[0];

    const heroLead = trending[0] || nowPlaying[0];
    if (topRatedStandout && heroLead && String(topRatedStandout.id) !== String(heroLead.id)) {
      return topRatedStandout;
    }
    return pool[1] || pool[0];
  }, [
    categoryFeeds.trending.source,
    categoryFeeds.trending.movies,
    categoryFeeds.now_playing.source,
    categoryFeeds.now_playing.movies,
  ]);

  useEffect(() => {
    if (!liveCandidate) {
      setHydratedMovie(null);
      return;
    }

    const needsDetails =
      !liveCandidate.detailsHydrated &&
      (!liveCandidate.director || !liveCandidate.runtime || liveCandidate.cast.length === 0);

    if (!needsDetails) {
      setHydratedMovie(liveCandidate);
      return;
    }

    let cancelled = false;
    const headers: Record<string, string> = {};
    if (tmdbKey) headers['x-tmdb-key'] = tmdbKey;

    fetch(
      `/api/movies/${liveCandidate.id}?region=${encodeURIComponent(region)}&title=${encodeURIComponent(liveCandidate.title)}`,
      { headers }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.movie) {
          setHydratedMovie(data.movie);
        }
      })
      .catch(() => {
        if (!cancelled) setHydratedMovie(liveCandidate);
      });

    return () => {
      cancelled = true;
    };
  }, [liveCandidate, region, tmdbKey]);

  const movie = hydratedMovie || liveCandidate || featuredMovie;
  const isLiveSpotlight = Boolean(liveCandidate);
  const inWatchlist = isInWatchlist(movie.id);

  return (
    <>
      <section
        id="featured"
        className="py-20 sm:py-24 px-4 sm:px-6 lg:px-12 bg-cine-bg border-t border-white/[0.06] reveal-hidden"
        aria-labelledby="featured-heading"
      >
        <div className="max-w-7xl mx-auto">
          <div className="mb-10">
            <p className="section-label mb-2.5">
              {isLiveSpotlight ? 'Live Spotlight' : "Editor's Selection"}
            </p>
            <h2
              id="featured-heading"
              className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-cine-foreground tracking-tight"
            >
              Featured Film
            </h2>
          </div>

          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="flex flex-col lg:flex-row">
              {/* Poster — 40% */}
              <div className="relative lg:w-[40%] aspect-[2/3] lg:aspect-auto lg:min-h-[580px] flex-shrink-0 bg-cine-surface">
                <AppImage
                  src={movie.poster}
                  alt={`${movie.title} official movie poster`}
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-cine-bg-secondary/80 hidden lg:block pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-cine-bg-secondary/85 via-transparent to-transparent lg:hidden pointer-events-none" />

                <div className="absolute inset-0 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="w-16 h-16 rounded-full bg-cine-accent/95 text-white flex items-center justify-center hover:scale-105 transition-transform duration-200 shadow-glow-accent"
                    aria-label={`Watch trailer for ${movie.title}`}
                  >
                    <PlayIcon className="w-7 h-7 ml-0.5 fill-current" />
                  </button>
                </div>
              </div>

              {/* Details — 60% */}
              <div className="flex-1 p-6 sm:p-8 lg:p-12 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-6">
                    <div className="inline-flex items-center gap-1.5 bg-cine-gold/10 border border-cine-gold/25 rounded-lg px-3 py-1">
                      <StarIcon className="w-3.5 h-3.5 text-cine-gold" />
                      <span className="font-display font-bold text-cine-gold text-sm tabular-nums">
                        {movie.rating > 0 ? movie.rating.toFixed(1) : 'TBA'}
                      </span>
                      {movie.rating > 0 && (
                        <span className="text-xs text-cine-muted font-body">/ 10</span>
                      )}
                    </div>

                    <span className="text-xs px-3 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-cine-foreground/75 font-body">
                      {movie.year}
                    </span>
                    {movie.runtime && (
                      <span className="text-xs px-3 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-cine-foreground/75 font-body">
                        {movie.runtime}
                      </span>
                    )}
                    {movie.genres.map((g) => (
                      <span
                        key={g}
                        className="text-xs px-3 py-1 rounded-lg bg-cine-primary/10 border border-cine-primary/25 text-cine-primary font-semibold font-body"
                      >
                        {g}
                      </span>
                    ))}
                  </div>

                  <h3 className="font-display font-extrabold text-3xl sm:text-4xl text-cine-foreground tracking-tight mb-2">
                    {movie.title}
                  </h3>
                  {movie.tagline && (
                    <p className="font-editorial italic text-lg text-cine-primary/85 mb-5">
                      &ldquo;{movie.tagline}&rdquo;
                    </p>
                  )}

                  {movie.director && (
                    <div className="flex items-center gap-2 mb-5">
                      <span className="text-[11px] text-cine-muted font-body uppercase tracking-widest">
                        Directed by
                      </span>
                      <span className="text-sm font-display font-bold text-cine-foreground">
                        {movie.director}
                      </span>
                    </div>
                  )}

                  {movie.synopsis && (
                    <p className="text-cine-foreground/80 font-body leading-relaxed mb-8 max-w-2xl text-sm sm:text-base">
                      {movie.synopsis}
                    </p>
                  )}

                  {/* Cast */}
                  {movie.cast.length > 0 && (
                    <div className="mb-8">
                      <p className="text-[11px] font-body font-bold uppercase tracking-widest text-cine-muted mb-3.5">
                        Starring Cast
                      </p>
                      <div
                        className={`grid grid-cols-1 sm:grid-cols-2 ${
                          movie.cast.length >= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
                        } gap-3`}
                      >
                        {movie.cast.slice(0, 6).map((actor) => (
                          <div
                            key={actor.name}
                            className="flex items-center gap-3 rounded-xl bg-cine-bg/70 p-2.5 border border-white/[0.08]"
                          >
                            <CastAvatar
                              name={actor.name}
                              photo={actor.photo}
                              size={36}
                              className="w-9 h-9"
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
                    </div>
                  )}

                  <div className="flex items-center gap-2 mb-8 text-sm text-cine-muted font-body">
                    <CalendarIcon className="w-4 h-4 text-cine-primary/70" />
                    <span>
                      Theatrical Release:{' '}
                      <span className="text-cine-foreground/85 font-semibold">
                        {movie.releaseDate}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="btn-accent inline-flex items-center gap-2 px-7 py-3 rounded-xl text-sm"
                    aria-label={`Watch trailer for ${movie.title}`}
                  >
                    <PlayIcon className="w-4 h-4 fill-current" />
                    <span>Watch Trailer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWatchlist(movie)}
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-display font-semibold border transition-colors ${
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

                  <Link
                    href={`/movie/${movie.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-display font-semibold text-cine-primary hover:underline underline-offset-4 sm:ml-auto py-2"
                  >
                    <span>Open Film Page</span>
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {showModal && <MovieModal movie={movie} onClose={() => setShowModal(false)} />}
    </>
  );
}
