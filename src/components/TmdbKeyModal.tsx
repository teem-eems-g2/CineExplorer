'use client';

import React, { useState, useEffect } from 'react';
import { ArrowPathIcon, ArrowUpRightIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useWatchlist } from '@/context/WatchlistContext';

export default function TmdbKeyModal() {
  const {
    isTmdbModalOpen,
    closeTmdbModal,
    tmdbKey,
    saveTmdbKey,
    refreshLiveMovies,
    isLiveLoading,
    showToast,
  } = useWatchlist();

  const [inputKey, setInputKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isTmdbModalOpen) {
      setInputKey(tmdbKey);
      setStatusMsg(null);
    }
  }, [isTmdbModalOpen, tmdbKey]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTmdbModal();
    };
    if (isTmdbModalOpen) {
      document.addEventListener('keydown', handleKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isTmdbModalOpen, closeTmdbModal]);

  if (!isTmdbModalOpen) return null;

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const key = inputKey.trim();
    if (!key) {
      saveTmdbKey('');
      closeTmdbModal();
      return;
    }

    setTesting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`https://api.themoviedb.org/3/movie/now_playing?api_key=${key}`);
      const data = await res.json();
      if (res.ok && data.results) {
        saveTmdbKey(key);
        setStatusMsg('Success! Connected to TMDB Live.');
        setTimeout(() => {
          refreshLiveMovies();
          closeTmdbModal();
        }, 700);
      } else {
        setStatusMsg(data.status_message || 'Invalid TMDB API Key. Please verify.');
        showToast('Invalid API Key provided', 'alert');
      }
    } catch {
      setStatusMsg('Network error validating key. Please try again.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tmdb-modal-title"
      onClick={(e) => e.target === e.currentTarget && closeTmdbModal()}
    >
      <div className="modal-content w-full max-w-lg rounded-3xl p-6 sm:p-8 border border-white/12 shadow-card-hover bg-cine-bg-secondary">
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${tmdbKey ? 'bg-emerald-400' : 'bg-amber-400'}`}
            />
            <h3
              id="tmdb-modal-title"
              className="font-display font-bold text-lg text-cine-foreground"
            >
              Live TMDB Movie Sync
            </h3>
          </div>

          <button
            type="button"
            onClick={closeTmdbModal}
            className="w-8 h-8 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center hover:bg-white/15 transition-colors text-cine-foreground/75"
            aria-label="Close"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="pt-5 space-y-4">
          <p className="text-sm text-cine-foreground/80 font-body leading-relaxed">
            Connect directly to <strong className="text-cine-foreground">TMDB</strong> to stream
            live theatrical releases, box office trends, and full catalog search.
          </p>

          <div className="p-4 rounded-2xl bg-cine-surface/80 border border-white/[0.08] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-body">
              <span className="text-cine-muted uppercase tracking-wider font-semibold">Status</span>
              <span
                className={`font-display font-bold ${
                  tmdbKey ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {tmdbKey ? 'Live TMDB Connected' : 'Curated Feed Active'}
              </span>
            </div>
            <p className="text-xs text-cine-muted font-body">
              {tmdbKey
                ? 'Actively syncing real-time releases from TMDB.'
                : 'Enter an optional TMDB v3 API key below to enable live theatrical feeds.'}
            </p>
          </div>

          <form onSubmit={handleTestAndSave} className="space-y-4 pt-1">
            <div>
              <label
                htmlFor="tmdbKeyInput"
                className="block text-[11px] font-display font-bold text-cine-muted uppercase tracking-wider mb-2"
              >
                TMDB v3 API Key
              </label>
              <input
                id="tmdbKeyInput"
                type="password"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="Paste your TMDB v3 API key..."
                className="w-full px-4 py-3 rounded-xl bg-cine-bg border border-white/12 text-cine-foreground font-mono text-sm focus:border-cine-primary focus:outline-none transition-colors"
              />
            </div>

            {statusMsg && (
              <p
                className={`text-xs font-body ${
                  statusMsg.startsWith('Success') ? 'text-emerald-400' : 'text-cine-accent'
                }`}
              >
                {statusMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <a
                href="https://www.themoviedb.org/settings/api"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-cine-primary hover:underline font-body inline-flex items-center gap-1"
              >
                <span>Get a free TMDB key</span>
                <ArrowUpRightIcon className="w-3 h-3" />
              </a>

              <div className="flex items-center gap-2">
                {tmdbKey && (
                  <button
                    type="button"
                    onClick={() => {
                      saveTmdbKey('');
                      setInputKey('');
                      closeTmdbModal();
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-display font-semibold text-cine-muted hover:text-cine-accent hover:bg-white/[0.05] transition-colors"
                  >
                    Disconnect
                  </button>
                )}

                <button
                  type="submit"
                  disabled={testing}
                  className="btn-primary px-5 py-2.5 rounded-xl text-xs disabled:opacity-50"
                >
                  {testing ? 'Testing...' : tmdbKey ? 'Update Key' : 'Connect Key'}
                </button>
              </div>
            </div>
          </form>

          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
            <span className="text-xs text-cine-muted font-body">Sync latest catalog feed</span>
            <button
              type="button"
              onClick={refreshLiveMovies}
              disabled={isLiveLoading}
              className="btn-ghost px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isLiveLoading ? 'animate-spin' : ''}`} />
              <span>{isLiveLoading ? 'Refreshing...' : 'Refresh Now'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
