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
import { getLiveMovieDetails, getLiveTrending, isTmdbConfigured } from '@/lib/tmdb';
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

async function resolveMovieForPage(id: string): Promise<Movie | undefined> {
  if (isTmdbConfigured()) {
    const live = await getLiveMovieDetails(id);
    if (live) return live;
  }

  const local = getMovieById(id);
  if (local) return local;

  const omdb = await getOmdbMovieDetails(id);
  return omdb || undefined;
}

export async function generateMetadata({ params }: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  const movie = await resolveMovieForPage(id);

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
      images: [movie.backdrop || movie.poster],
    },
  };
}

export default async function MoviePage({ params }: MoviePageProps) {
  const { id } = await params;
  const movie = await resolveMovieForPage(id);

  if (!movie) {
    notFound();
  }

  let similar = getSimilarMovies(movie.id, 6);
  if (similar.length === 0 && isTmdbConfigured()) {
    try {
      const livePool = await getLiveTrending(undefined, 'week');
      similar = livePool.filter((m) => String(m.id) !== String(movie.id)).slice(0, 6);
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
