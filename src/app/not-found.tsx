'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon, FilmIcon, HomeIcon } from '@heroicons/react/24/outline';

export default function NotFound() {
  const router = useRouter();

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/home');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-cine-bg text-cine-foreground px-6 py-16 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(230, 200, 150, 0.12) 0%, transparent 55%)',
        }}
      />

      <div className="relative z-10 text-center max-w-lg glass-card rounded-3xl p-8 sm:p-12 border border-white/10 shadow-card">
        <div className="w-12 h-12 rounded-2xl bg-cine-primary/10 border border-cine-primary/25 text-cine-primary flex items-center justify-center mx-auto mb-6">
          <FilmIcon className="w-6 h-6" />
        </div>

        <p className="section-label mb-3">Reel Missing · 404</p>
        <h1 className="font-display font-extrabold text-5xl sm:text-6xl tracking-tight text-cine-foreground mb-4">
          Scene Not Found
        </h1>
        <p className="text-sm sm:text-base text-cine-muted font-body leading-relaxed mb-8">
          The film or page you requested isn&apos;t in the archive or has moved. Return to the main
          marquee to keep exploring.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={handleGoBack}
            className="btn-ghost inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Go Back</span>
          </button>

          <Link
            href="/home"
            className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm"
          >
            <HomeIcon className="w-4 h-4" />
            <span>Back to CineExplorer</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
