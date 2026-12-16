import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  allMovies,
  featuredMovie,
  getMovieById,
  getSimilarMovies,
  type Movie,
} from '@/data/Movies';
import { getLiveMovieBundle, getLiveTrending, isTmdbConfigured } from '@/lib/tmdb';
import { getOmdbMovieDetails } from '@/lib/omdb';
import MovieDetailClient from './MovieDetailClient';

interface MoviePageProps {
  params: Promise<{ id: string }>;
}

export const dynamicParams = true;

export async function generateStaticParams() {
  const ids = [...allMovies, featuredMovie].map((m) => ({ id: m.id.toString() }));
  return ids;
}

async function resolveMovieForPage(
  id: string
): Promise<{ movie: Movie; similar: Movie[] } | undefined> {
  const local = getMovieById(id);
  const isSyntheticLocalId = Boolean(local) && /^\d+$/.test(id) && Number(id) < 400;

  if (!isSyntheticLocalId && isTmdbConfigured()) {
    const bundle = await getLiveMovieBundle(id);
    if (bundle) return bundle;
  }

  if (local) {
    return { movie: local, similar: getSimilarMovies(local.id, 6) };
  }

  if (/^tt/i.test(id) || (/^\d+$/.test(id) && Number(id) >= 10000)) {
    const omdb = await getOmdbMovieDetails(id);
    if (omdb) return { movie: omdb, similar: [] };
  }

  return undefined;
}

export async function generateMetadata({ params }: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  const resolved = await resolveMovieForPage(id);
  const movie = resolved?.movie;

  if (!movie) {
    return {
      title: 'Movie Not Found — CineExplorer',
    };
  }

  return {
    title: `${movie.title} (${movie.year}) — CineExplorer`,
    description: movie.synopsis,
    openGraph: {
      title: `${movie.title} (${movie.year})`,
      description: movie.synopsis,
      images: movie.backdrop || movie.poster ? [movie.backdrop || movie.poster] : undefined,
    },
  };
}

export default async function MoviePage({ params }: MoviePageProps) {
  const { id } = await params;
  const resolved = await resolveMovieForPage(id);

  if (!resolved) {
    notFound();
  }

  const { movie } = resolved;
  let similar = resolved.similar;
  if (similar.length === 0 && isTmdbConfigured()) {
    try {
      const livePool = await getLiveTrending(undefined, 'week', 1);
      similar = livePool.movies.filter((m) => String(m.id) !== String(movie.id)).slice(0, 6);
    } catch {
      similar = [];
    }
  }
  if (similar.length === 0) {
    similar = allMovies
      .filter(
        (m) => String(m.id) !== String(movie.id) && m.genres.some((g) => movie.genres.includes(g))
      )
      .slice(0, 6);
  }

  return <MovieDetailClient movie={movie} similarMovies={similar} />;
}
