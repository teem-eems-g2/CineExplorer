'use client';

import { useEffect } from 'react';

function revealElement(el: HTMLElement) {
  if (el.classList.contains('reveal-hidden')) {
    el.classList.remove('reveal-hidden');
    el.classList.add('reveal-visible');
  }
  if (el.classList.contains('reveal-hidden-left')) {
    el.classList.remove('reveal-hidden-left');
    el.classList.add('reveal-visible-left');
  }
  const children = el.querySelectorAll('[data-stagger]');
  children.forEach((child, i) => {
    const c = child as HTMLElement;
    c.style.transitionDelay = `${Math.min(i, 6) * 60}ms`;
    c.classList.remove('reveal-hidden');
    c.classList.add('reveal-visible');
  });
}

export default function ScrollAnimationProvider() {
  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('.reveal-hidden, .reveal-hidden-left, [data-observe]')
    );

    if (targets.length === 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      targets.forEach(revealElement);
      return;
    }

    const checkVisibleInViewport = () => {
      const vh = window.innerHeight || 900;
      targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh + 120) {
          revealElement(el);
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            revealElement(el);
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.01, rootMargin: '120px 0px -10px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    checkVisibleInViewport();

    window.addEventListener('scroll', checkVisibleInViewport, { passive: true });
    // Safety fallback so no section can ever remain hidden after initial render
    const safetyTimer = window.setTimeout(() => {
      targets.forEach(revealElement);
    }, 1500);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', checkVisibleInViewport);
      window.clearTimeout(safetyTimer);
    };
  }, []);

  return null;
}
