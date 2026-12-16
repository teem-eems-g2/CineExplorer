'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookmarkIcon, SparklesIcon, Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid';
import AppLogo from '@/components/ui/AppLogo';
import { useWatchlist } from '@/context/WatchlistContext';
import CinemaSoundscape from '@/components/CinemaSoundscape';

const NAV_ITEMS = [
  { id: 'trending', label: 'Trending', href: '/home#trending' },
  { id: 'moods', label: 'Moods', href: '/home#moods' },
  { id: 'double-feature', label: 'Double Bill', href: '/home#double-feature' },
  { id: 'featured', label: 'Featured', href: '/home#featured' },
  { id: 'categories', label: 'Browse', href: '/home#categories' },
];

export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === '/' || pathname === '/home';
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const {
    watchlist,
    openWatchlist,
    tmdbKey,
    openTmdbModal,
    openRoulette,
    categoryFeeds,
    activeCategory,
  } = useWatchlist();
  const activeFeed = categoryFeeds[activeCategory];
  const isTmdbActive =
    Boolean(tmdbKey) || Boolean(activeFeed?.tmdbConfigured) || activeFeed?.source === 'tmdb_live';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) {
      setActiveSection('');
      return;
    }

    const sectionIds = NAV_ITEMS.map((i) => i.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.2, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHome]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    if (mobileOpen) {
      document.addEventListener('keydown', handleEsc);
    }
    return () => document.removeEventListener('keydown', handleEsc);
  }, [mobileOpen]);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof NAV_ITEMS)[number]
  ) => {
    setMobileOpen(false);
    if (isHome) {
      const target = document.getElementById(item.id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
        window.history.replaceState(null, '', `#${item.id}`);
      }
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-cine-bg/90 backdrop-blur-xl border-b border-white/10 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.45)]'
          : 'bg-gradient-to-b from-cine-bg/85 via-cine-bg/45 to-transparent py-4'
      }`}
      role="banner"
    >
      <nav
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-4"
        aria-label="Main navigation"
      >
        {/* Brand */}
        <Link
          href="/home"
          className="flex items-center gap-2.5 group flex-shrink-0 whitespace-nowrap"
          aria-label="CineExplorer home"
        >
          <AppLogo size={34} className="group-hover:scale-105 transition-transform duration-200" />
          <span className="font-display font-bold text-lg tracking-tight text-cine-foreground">
            Cine<span className="text-cine-primary">Explorer</span>
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-5 xl:gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = isHome && activeSection === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className={`relative py-1 text-[13px] font-body font-medium whitespace-nowrap transition-colors duration-200 ${
                  isActive
                    ? 'text-cine-foreground'
                    : 'text-cine-foreground/60 hover:text-cine-foreground'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-cine-primary rounded-full"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2 flex-shrink-0">
          <CinemaSoundscape />

          <button
            type="button"
            onClick={openTmdbModal}
            className="h-9 px-3 rounded-lg text-xs font-display font-semibold whitespace-nowrap bg-white/[0.04] border border-white/10 text-cine-foreground/80 hover:text-cine-foreground hover:border-white/20 transition-colors flex items-center gap-2"
            title="Configure TMDB Live Movie Stream"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                isTmdbActive ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>{isTmdbActive ? 'TMDB Live' : 'Live Sync'}</span>
          </button>

          <button
            type="button"
            onClick={openRoulette}
            className="h-9 px-3 rounded-lg text-xs font-display font-semibold whitespace-nowrap bg-white/[0.04] border border-white/10 text-cine-foreground/80 hover:text-cine-primary hover:border-cine-primary/35 transition-colors flex items-center gap-1.5"
            title="Spin Cinema Roulette"
          >
            <SparklesIcon className="w-3.5 h-3.5 text-cine-primary flex-shrink-0" />
            <span>Roulette</span>
          </button>

          <button
            type="button"
            onClick={openWatchlist}
            className="h-9 px-3.5 rounded-lg text-xs font-display font-semibold whitespace-nowrap bg-cine-surface border border-white/12 text-cine-foreground hover:border-cine-primary/40 transition-colors flex items-center gap-2"
            aria-label="Open Watchlist"
          >
            {watchlist.length > 0 ? (
              <BookmarkSolidIcon className="w-3.5 h-3.5 text-cine-primary flex-shrink-0" />
            ) : (
              <BookmarkIcon className="w-3.5 h-3.5 text-cine-foreground/75 flex-shrink-0" />
            )}
            <span>Watchlist</span>
            {watchlist.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-cine-primary text-cine-bg text-[10px] font-bold leading-none tabular-nums">
                {watchlist.length}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={openTmdbModal}
            className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center"
            title="Live Sync"
            aria-label="Configure Live TMDB Sync"
          >
            <span
              className={`w-2 h-2 rounded-full ${tmdbKey ? 'bg-emerald-400' : 'bg-amber-400'}`}
            />
          </button>

          <button
            type="button"
            onClick={openWatchlist}
            className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center relative text-cine-foreground/85"
            aria-label="Open Watchlist"
          >
            <BookmarkIcon className="w-4 h-4" />
            {watchlist.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-cine-primary text-cine-bg text-[10px] font-bold flex items-center justify-center tabular-nums">
                {watchlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-cine-foreground"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <XMarkIcon className="w-4 h-4" /> : <Bars3Icon className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-cine-bg-secondary/95 backdrop-blur-2xl border-t border-white/10 px-5 py-5 space-y-2 shadow-2xl animate-fade-in">
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className="block px-3 py-2.5 rounded-lg text-sm font-body font-medium text-cine-foreground/80 hover:text-cine-foreground hover:bg-white/[0.05] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <CinemaSoundscape compact />
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openRoulette();
                }}
                className="flex-1 h-9 px-3 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-display font-semibold text-cine-foreground flex items-center justify-center gap-1.5"
              >
                <SparklesIcon className="w-3.5 h-3.5 text-cine-primary" />
                <span>Cinema Roulette</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openTmdbModal();
              }}
              className="w-full h-10 px-4 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-display font-semibold text-cine-foreground/85 flex items-center justify-center gap-2"
            >
              <span
                className={`w-2 h-2 rounded-full ${tmdbKey ? 'bg-emerald-400' : 'bg-amber-400'}`}
              />
              <span>{tmdbKey ? 'TMDB Live Connected' : 'Configure Live TMDB Sync'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
