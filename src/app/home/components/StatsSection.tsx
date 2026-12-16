'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

interface StatItem {
  value: number;
  suffix: string;
  label: string;
  description: string;
}

const stats: StatItem[] = [
  { value: 10000, suffix: '+', label: 'Global Catalog', description: 'Indexed via TMDB & OMDb' },
  { value: 50, suffix: '+', label: 'Genres & Eras', description: 'From classics to avant-garde' },
  { value: 15, suffix: 'm', label: 'Release Refresh', description: 'Automatic calendar sync' },
  {
    value: 5,
    suffix: ' Regions',
    label: 'Regional Rollouts',
    description: 'Localized release tracking',
  },
];

function useCountUp(target: number, duration = 1400, active: boolean) {
  const [count, setCount] = useState(target);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setCount(target);
      return;
    }
    let start = 0;
    const step = target / (duration / 16);
    setCount(0);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration, active]);

  return count;
}

function StatCard({ stat, active }: { stat: StatItem; active: boolean }) {
  const count = useCountUp(stat.value, 1400, active);
  const display =
    stat.value >= 1000
      ? count >= 1000
        ? `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`
        : count.toString()
      : count.toString();

  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8 text-center">
      <div className="font-display font-extrabold text-3xl sm:text-4xl text-cine-primary mb-1.5 tracking-tight tabular-nums">
        {display}
        {stat.suffix}
      </div>
      <div className="font-display font-bold text-cine-foreground text-base mb-1">{stat.label}</div>
      <div className="text-xs sm:text-sm text-cine-muted font-body leading-relaxed">
        {stat.description}
      </div>
    </div>
  );
}

export default function StatsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setActive(true);
      },
      { threshold: 0.2 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="stats"
      className="py-20 sm:py-24 px-4 sm:px-6 lg:px-12 bg-cine-bg border-t border-white/[0.06] reveal-hidden"
      aria-labelledby="stats-heading"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <p className="section-label mb-3">Powered by TMDB &amp; OMDb</p>
          <h2
            id="stats-heading"
            className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] text-cine-foreground tracking-tight mb-4"
          >
            Built for Cinema Discovery
          </h2>
          <p className="text-cine-muted font-body text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Real-time release tracking, curated double bills, and rich archival metadata in one
            place.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-16">
          {stats.map((stat) => (
            <StatCard key={stat.label} stat={stat} active={active} />
          ))}
        </div>

        <div className="divider mb-16" />

        <div className="relative rounded-3xl overflow-hidden glass-card p-8 sm:p-12 lg:p-14 text-center">
          <div
            className="absolute inset-0 opacity-25 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 40%, rgba(230,200,150,0.16) 0%, transparent 65%)',
            }}
          />

          <div className="relative z-10 max-w-xl mx-auto">
            <p className="section-label mb-3">Ready for Screening</p>
            <h3 className="font-display font-extrabold text-3xl sm:text-4xl text-cine-foreground tracking-tight mb-4 leading-tight">
              Explore the Archive
            </h3>
            <p className="text-cine-muted font-body text-sm sm:text-base mb-8">
              Jump back to the top search bar, browse genre collections, or build your personal
              watchlist.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href="#main-content"
                className="btn-primary inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm"
              >
                <MagnifyingGlassIcon className="w-4 h-4" />
                <span>Search Catalog</span>
              </a>
              <a
                href="#trending"
                className="btn-ghost inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm"
              >
                <span>Browse Trending</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
