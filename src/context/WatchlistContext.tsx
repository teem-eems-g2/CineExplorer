'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { type Movie, allMovies, featuredMovie, getCuratedCategoryMovies } from '@/data/Movies';
import {
  getBrowserTimeZone,
  mergeUniqueMovies,
  reconcileReleaseTransitions,
  shouldAutoRevalidateFeed,
  type DiscoveryCategory,
} from '@/lib/movieCatalog';

interface ToastData {
  id: number;
  message: string;
  type?: 'info' | 'success' | 'alert';
}

export interface CategoryFeedState {
  movies: Movie[];
  source: string;
  tmdbConfigured?: boolean;
  page: number;
  nextPage: number;
  totalPages: number;
  totalResults: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: string | null;
  fetchedAt: number | null;
  expiresAt: number | null;
  isLoading: boolean;
  isRefreshing: boolean;
  stale: boolean;
  degraded: boolean;
  error: string | null;
}

const CLIENT_STALE_MS: Record<DiscoveryCategory, number> = {
  now_playing: 5 * 60 * 1000, // 5 min
  upcoming: 5 * 60 * 1000, // 5 min
  trending: 15 * 60 * 1000, // 15 min
  toprated: 60 * 60 * 1000, // 60 min
};

const OPEN_TAB_CHECK_INTERVAL_MS = 60 * 1000; // 1 min active-tab freshness & midnight check

const STORAGE_KEY = 'cineexplorer_watchlist_v1';
const RATINGS_KEY = 'cineexplorer_ratings_v1';
const REGION_STORAGE = 'cineexplorer_region_v1';

function makeFeedState(cat: DiscoveryCategory): CategoryFeedState {
  const initialMovies = getCuratedCategoryMovies(cat);
  return {
    movies: initialMovies,
    source: 'curated_offline',
    page: 1,
    nextPage: 2,
    totalPages: 1,
    totalResults: initialMovies.length,
    hasMore: false,
    isLoadingMore: false,
    loadMoreError: null,
    fetchedAt: null,
    expiresAt: null,
    isLoading: false,
    isRefreshing: false,
    stale: true,
    degraded: false,
    error: null,
  };
}

function createInitialFeeds(): Record<DiscoveryCategory, CategoryFeedState> {
  return {
    now_playing: makeFeedState('now_playing'),
    trending: makeFeedState('trending'),
    toprated: makeFeedState('toprated'),
    upcoming: makeFeedState('upcoming'),
  };
}

interface WatchlistContextType {
  watchlist: Movie[];
  isInWatchlist: (movieId: number | string) => boolean;
  toggleWatchlist: (movie: Movie) => void;
  removeFromWatchlist: (movieId: number | string) => void;
  clearWatchlist: () => void;
  isWatchlistOpen: boolean;
  openWatchlist: () => void;
  closeWatchlist: () => void;
  ratings: Record<number, number>;
  rateMovie: (movieId: number, rating: number) => void;
  activeTrailerMovie: Movie | null;
  openTrailer: (movie: Movie) => void;
  closeTrailer: () => void;
  toasts: ToastData[];
  showToast: (message: string, type?: 'info' | 'success' | 'alert') => void;
  // Cinema Roulette
  isRouletteOpen: boolean;
  openRoulette: () => void;
  closeRoulette: () => void;
  // Category Feeds & Region
  region: string;
  setRegion: (nextRegion: string) => void;
  activeCategory: DiscoveryCategory;
  setActiveCategory: (category: DiscoveryCategory) => void;
  categoryFeeds: Record<DiscoveryCategory, CategoryFeedState>;
  loadCategoryFeed: (
    category: DiscoveryCategory,
    options?: { force?: boolean; silent?: boolean }
  ) => Promise<void>;
  loadMoreCategoryMovies: (category: DiscoveryCategory) => Promise<void>;
  liveNowPlaying: Movie[];
  setLiveNowPlaying: (movies: Movie[]) => void;
  isLiveLoading: boolean;
  refreshLiveMovies: () => Promise<void>;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);
  const [isRouletteOpen, setIsRouletteOpen] = useState(false);
  const [activeTrailerMovie, setActiveTrailerMovie] = useState<Movie | null>(null);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [region, setRegionState] = useState<string>('US');
  const [activeCategory, setActiveCategory] = useState<DiscoveryCategory>('now_playing');
  const [categoryFeeds, setCategoryFeeds] =
    useState<Record<DiscoveryCategory, CategoryFeedState>>(createInitialFeeds);

  const feedsRef = useRef(categoryFeeds);
  feedsRef.current = categoryFeeds;

  const inFlightRequestsRef = useRef<Map<string, Promise<void>>>(new Map());
  const lastFocusCheckRef = useRef<number>(0);

  const showToast = useCallback((message: string, type: 'info' | 'success' | 'alert' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const loadCategoryFeed = useCallback(
    async (
      category: DiscoveryCategory,
      options: { force?: boolean; silent?: boolean; overrideRegion?: string } = {}
    ) => {
      const { force = false, silent = false, overrideRegion } = options;
      const targetRegion = overrideRegion || region;
      const current = feedsRef.current[category];
      const nowMs = Date.now();
      const tz = getBrowserTimeZone();
      const decision = shouldAutoRevalidateFeed({
        fetchedAt: current.fetchedAt,
        expiresAt: current.expiresAt,
        nowMs,
        staleMs: CLIENT_STALE_MS[category],
        timeZone: tz,
        region: targetRegion,
        category,
        upcomingMovies: category === 'upcoming' ? current.movies : [],
      });

      if (!force && !overrideRegion && !decision.due) {
        return;
      }

      const requestKey = `${category}::${targetRegion}`;
      const existingPromise = inFlightRequestsRef.current.get(requestKey);
      if (existingPromise && !force) {
        return existingPromise;
      }

      setCategoryFeeds((prev) => ({
        ...prev,
        [category]: {
          ...prev[category],
          isLoading: !silent && prev[category].fetchedAt === null,
          isRefreshing: prev[category].fetchedAt !== null || silent,
          error: null,
        },
      }));

      const promise = (async () => {
        try {
          const params = new URLSearchParams({
            category,
            region: targetRegion,
            tz,
          });
          if (force) params.set('refresh', '1');

          const res = await fetch(`/api/movies?${params.toString()}`, {
            cache: force ? 'no-store' : 'default',
          });

          if (!res.ok) {
            throw new Error(`Feed unavailable (${res.status})`);
          }

          const data = await res.json();
          const parsedExpiresAt =
            typeof data.expiresAt === 'string' && !Number.isNaN(Date.parse(data.expiresAt))
              ? Date.parse(data.expiresAt)
              : Date.now() + CLIENT_STALE_MS[category];

          if (Array.isArray(data.movies) && data.movies.length > 0) {
            setCategoryFeeds((prev) => {
              const prevFeed = prev[category];
              const keepLoadedTail =
                !overrideRegion && prevFeed.page > 1 && prevFeed.movies.length > data.movies.length;
              const mergedMovies = keepLoadedTail
                ? mergeUniqueMovies(data.movies, prevFeed.movies)
                : data.movies;
              const resolvedPage = keepLoadedTail ? prevFeed.page : Number(data.page) || 1;
              const resolvedNextPage = keepLoadedTail
                ? prevFeed.nextPage
                : Number(data.nextPage) || resolvedPage + 1;
              const resolvedTotalPages = Number(data.totalPages) || 1;

              return {
                ...prev,
                [category]: {
                  ...prevFeed,
                  movies: mergedMovies,
                  source: data.source || 'curated_offline',
                  tmdbConfigured: Boolean(data.tmdbConfigured),
                  page: resolvedPage,
                  nextPage: resolvedNextPage,
                  totalPages: resolvedTotalPages,
                  totalResults: Number(data.totalResults) || mergedMovies.length,
                  hasMore:
                    typeof data.hasMore === 'boolean'
                      ? keepLoadedTail
                        ? resolvedNextPage <= resolvedTotalPages
                        : data.hasMore
                      : false,
                  loadMoreError: null,
                  fetchedAt: Date.now(),
                  expiresAt: parsedExpiresAt,
                  isLoading: false,
                  isRefreshing: false,
                  stale: Boolean(data.stale),
                  degraded: Boolean(data.degraded),
                  error: data.degraded
                    ? data.error || 'Showing cached movies while reconnecting.'
                    : null,
                },
              };
            });

            if (force && data.source === 'tmdb_live') {
              showToast(`Synced ${data.movies.length} live titles from TMDB.`, 'success');
            }
          } else {
            // Preserve existing movies if upstream returns empty
            setCategoryFeeds((prev) => ({
              ...prev,
              [category]: {
                ...prev[category],
                tmdbConfigured: Boolean(data.tmdbConfigured),
                fetchedAt: prev[category].fetchedAt ?? Date.now(),
                expiresAt: parsedExpiresAt,
                isLoading: false,
                isRefreshing: false,
                degraded: true,
                error: 'No updated entries returned; preserving existing catalog.',
              },
            }));
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to reach movie service.';
          // Preserve previously loaded movies during temporary network failures
          setCategoryFeeds((prev) => ({
            ...prev,
            [category]: {
              ...prev[category],
              isLoading: false,
              isRefreshing: false,
              stale: true,
              degraded: true,
              error: `${msg} Showing cached selection.`,
            },
          }));
        } finally {
          inFlightRequestsRef.current.delete(requestKey);
        }
      })();

      inFlightRequestsRef.current.set(requestKey, promise);
      return promise;
    },
    [region, showToast]
  );

  const loadMoreCategoryMovies = useCallback(
    async (category: DiscoveryCategory) => {
      const current = feedsRef.current[category];
      if (!current.hasMore || current.isLoadingMore || current.isLoading) return;

      const targetPage = current.nextPage || current.page + 1;
      const requestKey = `more::${category}::${region}::p${targetPage}`;
      const existingPromise = inFlightRequestsRef.current.get(requestKey);
      if (existingPromise) return existingPromise;

      setCategoryFeeds((prev) => ({
        ...prev,
        [category]: {
          ...prev[category],
          isLoadingMore: true,
          loadMoreError: null,
        },
      }));

      const promise = (async () => {
        try {
          const tz = getBrowserTimeZone();
          const params = new URLSearchParams({
            category,
            region,
            tz,
            page: String(targetPage),
          });
          const res = await fetch(`/api/movies?${params.toString()}`);
          const data = await res.json().catch(() => null);

          if (!res.ok || !data) {
            throw new Error(data?.error || `Unable to load page ${targetPage} (${res.status})`);
          }

          const incoming: Movie[] = Array.isArray(data.movies) ? data.movies : [];
          setCategoryFeeds((prev) => {
            const prevFeed = prev[category];
            const combined = mergeUniqueMovies(prevFeed.movies, incoming);
            const totalPages = Number(data.totalPages) || prevFeed.totalPages;
            const currentPage = Number(data.page) || targetPage;
            const nextPage = Number(data.nextPage) || currentPage + 1;
            return {
              ...prev,
              [category]: {
                ...prevFeed,
                movies: combined,
                source: data.source || prevFeed.source,
                page: currentPage,
                nextPage,
                totalPages,
                totalResults: Number(data.totalResults) || prevFeed.totalResults,
                hasMore: Boolean(data.hasMore) && nextPage <= totalPages,
                isLoadingMore: false,
                loadMoreError: null,
              },
            };
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to load additional titles.';
          setCategoryFeeds((prev) => ({
            ...prev,
            [category]: {
              ...prev[category],
              isLoadingMore: false,
              loadMoreError: msg,
            },
          }));
        } finally {
          inFlightRequestsRef.current.delete(requestKey);
        }
      })();

      inFlightRequestsRef.current.set(requestKey, promise);
      return promise;
    },
    [region]
  );

  const refreshLiveMovies = useCallback(async () => {
    await loadCategoryFeed(activeCategory, { force: true });
  }, [activeCategory, loadCategoryFeed]);

  // Hydrate persisted state once on client
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setWatchlist(parsed);
      } else {
        const initial = [featuredMovie, allMovies[1]].filter(Boolean);
        setWatchlist(initial);
      }

      const storedRatings = localStorage.getItem(RATINGS_KEY);
      if (storedRatings) setRatings(JSON.parse(storedRatings));

      const storedRegion = localStorage.getItem(REGION_STORAGE);
      if (storedRegion) setRegionState(storedRegion);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Load active category immediately & quietly hydrate hero/spotlight feeds on mount or region change
  useEffect(() => {
    loadCategoryFeed(activeCategory);
    const backgroundCats: DiscoveryCategory[] = (
      ['now_playing', 'trending', 'upcoming'] as DiscoveryCategory[]
    ).filter((cat) => cat !== activeCategory);
    for (const cat of backgroundCats) {
      loadCategoryFeed(cat, { silent: true });
    }
  }, [activeCategory, region, loadCategoryFeed]);

  // Continuous background revalidation & release-date transition ticker while app stays open,
  // complemented by visibilitychange/focus handlers when returning to the tab.
  useEffect(() => {
    const checkAndRevalidateFeeds = (bypassDebounce = false) => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const nowMs = Date.now();
      if (!bypassDebounce && nowMs - lastFocusCheckRef.current < 10_000) return;
      lastFocusCheckRef.current = nowMs;

      const tz = getBrowserTimeZone();
      const snapshot = feedsRef.current;

      // Immediately reconcile local release-date rollovers while network refresh runs
      const transition = reconcileReleaseTransitions({
        nowPlaying: snapshot.now_playing.movies,
        upcoming: snapshot.upcoming.movies,
        now: new Date(nowMs),
        timeZone: tz,
        region,
      });

      if (transition.transitionedIds.length > 0) {
        setCategoryFeeds((prev) => ({
          ...prev,
          now_playing: { ...prev.now_playing, movies: transition.nowPlaying },
          upcoming: { ...prev.upcoming, movies: transition.upcoming },
        }));
      }

      const tracked: DiscoveryCategory[] = Array.from(
        new Set<DiscoveryCategory>([activeCategory, 'now_playing', 'upcoming', 'trending'])
      );

      for (const cat of tracked) {
        const feed = snapshot[cat];
        const decision = shouldAutoRevalidateFeed({
          fetchedAt: feed.fetchedAt,
          expiresAt: feed.expiresAt,
          nowMs,
          staleMs: CLIENT_STALE_MS[cat],
          timeZone: tz,
          region,
          category: cat,
          upcomingMovies: cat === 'upcoming' ? feed.movies : [],
        });

        if (decision.due && decision.reason !== 'initial') {
          loadCategoryFeed(cat, {
            silent: true,
            force: decision.reason === 'date_rollover',
          });
        }
      }
    };

    const handleRevisit = () => checkAndRevalidateFeeds(false);
    const interval = setInterval(() => checkAndRevalidateFeeds(true), OPEN_TAB_CHECK_INTERVAL_MS);

    document.addEventListener('visibilitychange', handleRevisit);
    window.addEventListener('focus', handleRevisit);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleRevisit);
      window.removeEventListener('focus', handleRevisit);
    };
  }, [activeCategory, region, loadCategoryFeed]);

  const setRegion = useCallback(
    (nextRegion: string) => {
      const normalized = nextRegion.toUpperCase();
      setRegionState(normalized);
      try {
        localStorage.setItem(REGION_STORAGE, normalized);
      } catch {
        // Ignore storage errors
      }
      setCategoryFeeds((prev) => ({
        now_playing: {
          ...prev.now_playing,
          page: 1,
          nextPage: 2,
          fetchedAt: null,
          expiresAt: null,
          loadMoreError: null,
          stale: true,
        },
        trending: {
          ...prev.trending,
          page: 1,
          nextPage: 2,
          fetchedAt: null,
          expiresAt: null,
          loadMoreError: null,
          stale: true,
        },
        toprated: {
          ...prev.toprated,
          page: 1,
          nextPage: 2,
          fetchedAt: null,
          expiresAt: null,
          loadMoreError: null,
          stale: true,
        },
        upcoming: {
          ...prev.upcoming,
          page: 1,
          nextPage: 2,
          fetchedAt: null,
          expiresAt: null,
          loadMoreError: null,
          stale: true,
        },
      }));
      loadCategoryFeed(activeCategory, { force: true, overrideRegion: normalized });
    },
    [activeCategory, loadCategoryFeed]
  );

  const setLiveNowPlaying = useCallback((movies: Movie[]) => {
    setCategoryFeeds((prev) => ({
      ...prev,
      now_playing: {
        ...prev.now_playing,
        movies,
        fetchedAt: Date.now(),
        stale: false,
      },
    }));
  }, []);

  const isInWatchlist = useCallback(
    (movieId: number | string) => watchlist.some((m) => String(m.id) === String(movieId)),
    [watchlist]
  );

  const toggleWatchlist = useCallback(
    (movie: Movie) => {
      setWatchlist((prev) => {
        const exists = prev.some((m) => String(m.id) === String(movie.id));
        let updated: Movie[];
        if (exists) {
          updated = prev.filter((m) => String(m.id) !== String(movie.id));
          showToast(`Removed "${movie.title}" from Watchlist`, 'info');
        } else {
          updated = [movie, ...prev];
          showToast(`Added "${movie.title}" to Watchlist!`, 'success');
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage access errors
        }
        return updated;
      });
    },
    [showToast]
  );

  const removeFromWatchlist = useCallback(
    (movieId: number | string) => {
      setWatchlist((prev) => {
        const item = prev.find((m) => String(m.id) === String(movieId));
        const updated = prev.filter((m) => String(m.id) !== String(movieId));
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage access errors
        }
        if (item) {
          showToast(`Removed "${item.title}" from Watchlist`, 'info');
        }
        return updated;
      });
    },
    [showToast]
  );

  const clearWatchlist = useCallback(() => {
    setWatchlist([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    showToast('Watchlist cleared', 'info');
  }, [showToast]);

  const rateMovie = useCallback(
    (movieId: number, rating: number) => {
      setRatings((prev) => {
        const updated = { ...prev, [movieId]: rating };
        try {
          localStorage.setItem(RATINGS_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage access errors
        }
        showToast(`Rated ${rating}/10 ★`, 'success');
        return updated;
      });
    },
    [showToast]
  );

  const openWatchlist = useCallback(() => setIsWatchlistOpen(true), []);
  const closeWatchlist = useCallback(() => setIsWatchlistOpen(false), []);

  const openRoulette = useCallback(() => setIsRouletteOpen(true), []);
  const closeRoulette = useCallback(() => setIsRouletteOpen(false), []);

  const openTrailer = useCallback((movie: Movie) => setActiveTrailerMovie(movie), []);
  const closeTrailer = useCallback(() => setActiveTrailerMovie(null), []);

  return (
    <WatchlistContext.Provider
      value={{
        watchlist,
        isInWatchlist,
        toggleWatchlist,
        removeFromWatchlist,
        clearWatchlist,
        isWatchlistOpen,
        openWatchlist,
        closeWatchlist,
        ratings,
        rateMovie,
        activeTrailerMovie,
        openTrailer,
        closeTrailer,
        toasts,
        showToast,
        isRouletteOpen,
        openRoulette,
        closeRoulette,
        region,
        setRegion,
        activeCategory,
        setActiveCategory,
        categoryFeeds,
        loadCategoryFeed,
        loadMoreCategoryMovies,
        liveNowPlaying: categoryFeeds.now_playing.movies,
        setLiveNowPlaying,
        isLiveLoading:
          categoryFeeds[activeCategory].isLoading || categoryFeeds[activeCategory].isRefreshing,
        refreshLiveMovies,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (!context) {
    throw new Error('useWatchlist must be used within a WatchlistProvider');
  }
  return context;
}
