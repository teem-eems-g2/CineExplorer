import React from 'react';
import Link from 'next/link';
import AppLogo from '@/components/ui/AppLogo';
import {
  EnvelopeIcon,
  PhoneIcon,
  AcademicCapIcon,
  ArrowUpRightIcon,
} from '@heroicons/react/24/outline';

export default function Footer() {
  return (
    <footer
      className="bg-cine-bg border-t border-white/[0.08] py-16 px-6 lg:px-12"
      role="contentinfo"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & Creator */}
          <div className="max-w-xs">
            <Link href="/home" className="inline-flex items-center gap-2.5 mb-4">
              <AppLogo size={32} />
              <span className="font-display font-bold text-base text-cine-foreground tracking-tight">
                Cine<span className="text-cine-primary">Explorer</span>
              </span>
            </Link>
            <p className="text-sm text-cine-muted font-body leading-relaxed mb-5">
              A curated cinema discovery archive built for exploring films, official trailers,
              editorial pairings, and personal watchlists.
            </p>

            <div className="rounded-xl bg-cine-surface/70 border border-white/[0.08] p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <AcademicCapIcon className="w-4 h-4 text-cine-primary" />
                <span className="text-[11px] font-display font-semibold uppercase tracking-wider text-cine-primary">
                  Project Creator
                </span>
              </div>
              <p className="text-sm font-display font-bold text-cine-foreground">Solomon Fentaw</p>
              <p className="text-xs text-cine-muted font-body mt-0.5">
                3rd Year CS Student · Mekelle University
              </p>
            </div>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="text-xs font-display font-bold uppercase tracking-widest text-cine-foreground/85 mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5">
              {[
                { label: 'New & Trending', href: '/home#trending' },
                { label: 'Mood Matcher', href: '/home#moods' },
                { label: 'Double Feature', href: '/home#double-feature' },
                { label: 'Featured Film', href: '/home#featured' },
                { label: 'Browse Genres', href: '/home#categories' },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm font-body text-cine-muted hover:text-cine-primary transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-xs font-display font-bold uppercase tracking-widest text-cine-foreground/85 mb-4">
              Contact
            </h3>
            <div className="flex flex-col gap-3">
              <a
                href="tel:+251914131094"
                className="inline-flex items-center gap-2.5 text-sm font-body text-cine-muted hover:text-cine-primary transition-colors"
              >
                <PhoneIcon className="w-4 h-4 flex-shrink-0" />
                <span>+251 914 131 094</span>
              </a>
              <a
                href="mailto:solomonfentaw884@gmail.com"
                className="inline-flex items-center gap-2.5 text-sm font-body text-cine-muted hover:text-cine-primary transition-colors break-all"
              >
                <EnvelopeIcon className="w-4 h-4 flex-shrink-0" />
                <span>solomonfentaw884@gmail.com</span>
              </a>
            </div>
          </div>

          {/* Portfolio & Profiles */}
          <div>
            <h3 className="text-xs font-display font-bold uppercase tracking-widest text-cine-foreground/85 mb-4">
              Portfolio
            </h3>
            <ul className="space-y-2.5">
              {[
                { label: 'LinkedIn', href: 'https://www.linkedin.com/in/solomon-fentaw/' },
                { label: 'GitHub', href: 'https://github.com/Henry24-94' },
                {
                  label: 'Vercel Profile',
                  href: 'https://vercel.com/solomon-fentaws-projects-aed1ec90',
                },
                { label: 'Portfolio Site 1', href: 'https://henrysolomon.vercel.app/' },
                { label: 'Portfolio Site 2', href: 'https://solomonfentaw.vercel.app/' },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-body text-cine-muted hover:text-cine-primary transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRightIcon className="w-3.5 h-3.5 opacity-60" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom row & TMDB Attribution */}
        <div className="mt-12 pt-6 border-t border-white/[0.08] flex flex-col md:flex-row justify-between items-center gap-5">
          <div className="space-y-2 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 text-xs text-cine-muted font-body">
              <span>© 2026 CineExplorer. Crafted by Solomon Fentaw.</span>
            </div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-[11px] text-cine-muted/85 font-body">
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Movie Database (TMDB)"
                className="inline-flex items-center px-2 py-0.5 rounded bg-[#032541] border border-[#01B4E4]/40 text-[#90CEA1] font-display font-extrabold text-[10px] tracking-[0.14em] hover:border-[#01B4E4] transition-colors"
              >
                TMDB
              </a>
              <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {[
              {
                label: 'LinkedIn',
                href: 'https://www.linkedin.com/in/solomon-fentaw/',
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                ),
              },
              {
                label: 'GitHub',
                href: 'https://github.com/Henry24-94',
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                ),
              },
              {
                label: 'Vercel',
                href: 'https://vercel.com/solomon-fentaws-projects-aed1ec90',
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M24 1.61H14.06L12 5.16 9.94 1.61H0L12 22.39ZM12 14.08 5.16 2.23H9.59L12 6.41l2.41-4.18h4.43Z" />
                  </svg>
                ),
              },
            ].map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-cine-muted hover:text-cine-primary hover:border-cine-primary/35 transition-colors duration-200"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
