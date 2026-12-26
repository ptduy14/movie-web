'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { getFirebaseAuth } from 'lib/firebase';
import firebaseServices from 'services/firebase-services';
import { saveRecentMovie, getRecentMovie } from 'lib/recent-movies-storage';
import { analytics } from 'lib/posthog/events';
import type DetailMovie from 'types/detail-movie';
import type { IRecentMovie } from 'types/recent-movie';
import type { PlaybackSnapshot } from 'hooks/useVidsrcBridge';

/**
 * Watch-progress persistence.
 *
 * Reads a playback snapshot rather than a `<video>` element, because the
 * watch page has two surfaces — the hls.js player and the vidsrc iframe
 * fallback — and both feed the same `PlaybackSnapshot` shape
 * (`useVideoElementBridge` / `useVidsrcBridge`). Storage: localStorage every
 * 20s for everyone, Firestore every 60s for signed-in users, plus
 * force-syncs on pause, tab-hide and unload.
 *
 * The saved `episodeLink` is the episode's playable address — its m3u8 when
 * it has one, else its embed URL — and a record matches an episode by
 * either, so progress saved on one surface still resumes on the other.
 */

/** Does this stored link point at `ep`? */
function matchesEpisode(link: string, ep: { link_m3u8?: string; link_embed?: string } | undefined) {
  return !!ep && !!link && (ep.link_m3u8 === link || ep.link_embed === link);
}

/** Extract resume-prompt fields. Returns null when no usable progress. */
function toRestoredProgress(entry: IRecentMovie | null): {
  position: number;
  episodeIndex: number;
  episodeLink: string;
} | null {
  if (!entry || typeof entry.progressTime !== 'number' || entry.progressTime <= 0) {
    return null;
  }
  return {
    position: entry.progressTime,
    episodeIndex: entry.progressEpIndex ?? 0,
    episodeLink: entry.progressEpLink ?? '',
  };
}

const LS_INTERVAL_MS = 20_000;
const FS_INTERVAL_MS = 60_000;
const MIN_PROGRESS_TO_SHOW = 60;

/**
 * Firebase Auth loads lazily, so after a page reload Firestore treats a
 * signed-in user as a guest until this resolves.
 */
async function loadSignedInUser(userId: string) {
  const auth = await getFirebaseAuth();
  await auth.authStateReady();
  return auth.currentUser?.uid === userId ? auth.currentUser : null;
}

export interface RestoredProgress {
  position: number;
  episodeIndex: number;
  episodeLink: string;
}

export interface UseVideoProgressOptions {
  movie: DetailMovie;
  /** Latest playback snapshot from the vidsrc bridge. */
  playbackRef: React.RefObject<PlaybackSnapshot>;
  episodeIndex: number;
  episodeLink: string;
  serverIndex: number;
  setEpisodeIndex: React.Dispatch<React.SetStateAction<number>>;
  setEpisodeLink: React.Dispatch<React.SetStateAction<string>>;
  setServerIndex?: React.Dispatch<React.SetStateAction<number>>;
}

export interface UseVideoProgressReturn {
  restoredProgress: RestoredProgress;
  isShowResumePrompt: boolean;
  handleAcceptResume: () => void;
  handleRejectResume: () => void;
  setVideoProgress: React.Dispatch<React.SetStateAction<number | null>>;
  videoProgress: number | null;
  /** Call from the bridge's status handler so a pause force-syncs. */
  handlePlaybackPaused: () => void;
}

export function useVideoProgress({
  movie,
  playbackRef,
  episodeIndex,
  episodeLink,
  serverIndex,
  setEpisodeIndex,
  setEpisodeLink,
  setServerIndex,
}: UseVideoProgressOptions): UseVideoProgressReturn {
  const user = useSelector((state: any) => state.auth.user);

  const [restoredProgress, setRestoredProgress] = useState<RestoredProgress>({
    position: 0,
    episodeIndex: 0,
    episodeLink: '',
  });
  const [isShowResumePrompt, setIsShowResumePrompt] = useState(false);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);

  const movieId = movie.movie._id;

  // Refs prevent stale closures in async callbacks and event handlers.
  const progressRef = useRef({ episodeIndex, episodeLink, serverIndex });
  progressRef.current = { episodeIndex, episodeLink, serverIndex };

  const userRef = useRef(user);
  userRef.current = user;

  // Kept ready because `pagehide` can't wait for an async token lookup.
  const idTokenRef = useRef<string | null>(null);

  const hasRestoredRef = useRef(false);

  /**
   * Guard against resuming into an episode that no longer exists — or one
   * whose stream moved to a new host since the record was written, which
   * the catalog has done three times in a year.
   */
  const isValidEpisodeLink = useCallback(
    (link: string) => {
      if (!link) return false;
      for (const ep of movie.episodes || []) {
        for (const s of ep.server_data || []) {
          if (matchesEpisode(link, s)) return true;
        }
      }
      return false;
    },
    [movie.episodes]
  );

  /** Single shape used for both localStorage and Firestore writes. */
  const buildRecentMovieEntry = useCallback(
    (time: number): IRecentMovie => {
      const rawDuration = playbackRef.current?.duration;
      const validDuration =
        typeof rawDuration === 'number' && isFinite(rawDuration) && rawDuration > 0
          ? rawDuration
          : undefined;
      return {
        id: movie.movie._id,
        slug: movie.movie.slug,
        thumb_url: movie.movie.thumb_url,
        name: movie.movie.name,
        origin_name: movie.movie.origin_name,
        lang: movie.movie.lang,
        quality: movie.movie.quality,
        progressTime: time,
        progressEpIndex: progressRef.current.episodeIndex,
        progressEpLink: progressRef.current.episodeLink,
        progressDuration: validDuration,
      };
    },
    [movie.movie, playbackRef]
  );

  const saveToLocalStorage = useCallback(
    (time: number) => {
      if (time <= 0) return;
      saveRecentMovie(buildRecentMovieEntry(time));
    },
    [buildRecentMovieEntry]
  );

  const syncToFirestore = useCallback(
    async (time: number) => {
      const currentUser = userRef.current;
      if (!currentUser || time <= 0) return;
      await firebaseServices.updateWatchProgress(buildRecentMovieEntry(time), currentUser.id);
    },
    [buildRecentMovieEntry]
  );

  const forceSyncRef = useRef<(time: number) => void>(() => {});
  forceSyncRef.current = (time: number) => {
    saveToLocalStorage(time);
    if (userRef.current) syncToFirestore(time);
  };

  // Keep a valid ID token at hand. `getIdToken` only hits the network when the
  // cached token is about to expire (they last an hour).
  useEffect(() => {
    idTokenRef.current = null;
    if (!user?.id) return;
    let cancelled = false;

    const refreshToken = async () => {
      try {
        const signedInUser = await loadSignedInUser(user.id);
        const token = signedInUser ? await signedInUser.getIdToken() : null;
        if (!cancelled) idTokenRef.current = token;
      } catch {
        // Offline or auth failed to load: keep what we have, retry next tick.
      }
    };

    refreshToken();
    const timer = setInterval(refreshToken, FS_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user?.id]);

  // Logged users: Firestore first, localStorage as fallback (handles sync
  // lag or a transient FS read failure).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      // Reading before auth is ready looks like "no entry", and the local copy
      // would then overwrite fresher progress from another device.
      await loadSignedInUser(user.id).catch(() => null);
      if (cancelled) return;

      const fsEntry = await firebaseServices.getRecentMovie(user.id, movieId);
      let progress = toRestoredProgress(fsEntry);

      if (!progress) {
        const lsEntry = getRecentMovie(movieId);
        progress = toRestoredProgress(lsEntry);
        if (progress && lsEntry) {
          firebaseServices.updateWatchProgress(lsEntry, user.id);
        }
      }

      if (cancelled || !progress) return;
      if (progress.position < MIN_PROGRESS_TO_SHOW || hasRestoredRef.current) return;
      if (!isValidEpisodeLink(progress.episodeLink)) return;

      hasRestoredRef.current = true;
      setRestoredProgress(progress);
      setTimeout(() => {
        if (!cancelled) setIsShowResumePrompt(true);
      }, 2000);
    })();

    return () => {
      cancelled = true;
    };
  }, [movieId, user?.id, isValidEpisodeLink]);

  // Guests: read from localStorage.
  useEffect(() => {
    if (user) return;
    const progress = toRestoredProgress(getRecentMovie(movieId));
    if (!progress || hasRestoredRef.current) return;
    if (progress.position < MIN_PROGRESS_TO_SHOW || !isValidEpisodeLink(progress.episodeLink)) return;

    hasRestoredRef.current = true;
    setRestoredProgress(progress);
    const t = setTimeout(() => setIsShowResumePrompt(true), 2000);
    return () => clearTimeout(t);
  }, [movieId, user, isValidEpisodeLink]);

  const isPlaying = useCallback(
    () => playbackRef.current?.status === 'playing' && playbackRef.current.currentTime > 0,
    [playbackRef]
  );

  // Auto-save to localStorage every 20s (guest + auth).
  useEffect(() => {
    const id = setInterval(() => {
      if (isPlaying()) saveToLocalStorage(playbackRef.current!.currentTime);
    }, LS_INTERVAL_MS);
    return () => clearInterval(id);
  }, [saveToLocalStorage, isPlaying, playbackRef]);

  // Auto-sync to Firestore every 60s (auth only).
  useEffect(() => {
    if (!user) return;
    const id = setInterval(() => {
      if (isPlaying()) syncToFirestore(playbackRef.current!.currentTime);
    }, FS_INTERVAL_MS);
    return () => clearInterval(id);
  }, [user, syncToFirestore, isPlaying, playbackRef]);

  /**
   * Force-sync on pause. The iframe has no `pause` DOM event to listen for,
   * so the watch page routes the bridge's status transition here instead.
   */
  const handlePlaybackPaused = useCallback(() => {
    const time = playbackRef.current?.currentTime ?? 0;
    if (time > 0) forceSyncRef.current(time);
  }, [playbackRef]);

  // Force-sync on visibility hide / page hide / SPA unmount.
  useEffect(() => {
    let lastSavedAt = 0;

    const debouncedForceSync = () => {
      const now = Date.now();
      if (now - lastSavedAt < 2000) return;
      lastSavedAt = now;
      const time = playbackRef.current?.currentTime ?? 0;
      if (time > 0) forceSyncRef.current(time);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') debouncedForceSync();
    };

    // pagehide: auth → sendBeacon (survives tab close), else → sync localStorage.
    const handlePageHide = () => {
      const idToken = idTokenRef.current;
      const time = playbackRef.current?.currentTime ?? 0;
      if (time <= 0) return;

      if (userRef.current && idToken) {
        const payload = JSON.stringify({
          idToken,
          movie: buildRecentMovieEntry(time),
        });
        navigator.sendBeacon(
          '/api/progress/sync',
          new Blob([payload], { type: 'application/json' })
        );
      } else {
        saveRecentMovie(buildRecentMovieEntry(time));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      const time = playbackRef.current?.currentTime ?? 0;
      if (time > 0) saveRecentMovie(buildRecentMovieEntry(time));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId]);

  const handleAcceptResume = useCallback(() => {
    const { position, episodeIndex: epIdx, episodeLink: epLink } = restoredProgress;

    if (setServerIndex && movie.episodes) {
      for (let i = 0; i < movie.episodes.length; i++) {
        const found = movie.episodes[i].server_data?.some((s) => matchesEpisode(epLink, s));
        if (found) {
          setServerIndex(i);
          break;
        }
      }
    }

    setEpisodeIndex(epIdx);
    setEpisodeLink(epLink);
    // The hls.js player seeks to this; the iframe fallback rebuilds its URL
    // with `?startAt=` instead, since it can't be seeked from outside.
    setVideoProgress(position);
    setIsShowResumePrompt(false);
    analytics.resumeAccepted(movieId, position);
  }, [restoredProgress, setEpisodeIndex, setEpisodeLink, setServerIndex, movie.episodes, movieId]);

  const handleRejectResume = useCallback(() => {
    setIsShowResumePrompt(false);
    analytics.resumeRejected(movieId, restoredProgress.position);
  }, [movieId, restoredProgress.position]);

  return {
    restoredProgress,
    isShowResumePrompt,
    handleAcceptResume,
    handleRejectResume,
    setVideoProgress,
    videoProgress,
    handlePlaybackPaused,
  };
}
