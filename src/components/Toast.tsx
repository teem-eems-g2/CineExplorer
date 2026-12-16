'use client';

import React from 'react';
import { CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/solid';
import { useWatchlist } from '@/context/WatchlistContext';

export default function Toast() {
  const { toasts } = useWatchlist();

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-cine-surface/95 border border-white/12 shadow-card-hover backdrop-blur-xl animate-fade-in-up text-xs sm:text-sm font-body text-cine-foreground"
          style={{ minWidth: '250px', maxWidth: '360px' }}
        >
          {toast.type === 'success' ? (
            <CheckCircleIcon className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          ) : (
            <ExclamationCircleIcon className="w-5 h-5 text-cine-primary flex-shrink-0" />
          )}
          <span className="flex-1 font-medium leading-snug">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
