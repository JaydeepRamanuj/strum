import { useEffect } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { setResumePoint } from '@/features/player/playerStore';
import { subscribePodcasts, subscribeProgress, subscribePublicPodcasts } from './podcastApi';
import { EMPTY_PODCASTS, recordProgress, usePodcastStore } from './podcastStore';
import { isDone, resumeAt } from './progress';
import { trackProgress } from './progressTracker';

/**
 * Mount once inside the signed-in layout. Keeps podcasts and progress up to date, tells the player
 * where each episode was left, and saves how far the user gets.
 */
export function usePodcastSession(): void {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!uid) return;
    const set = usePodcastStore.setState;
    const { getState } = usePodcastStore;
    set({ ...EMPTY_PODCASTS, uid });
    // A list that can't load counts as empty, so nothing waits for it.
    const stops = [
      subscribePodcasts(
        uid,
        (own) => set({ own, ownError: false }),
        () => set((s) => ({ own: s.own ?? [], ownError: true })),
      ),
      subscribePublicPodcasts(
        (shared) => set({ shared, sharedError: false }),
        () => set((s) => ({ shared: s.shared ?? [], sharedError: true })),
      ),
      subscribeProgress(
        uid,
        (progress) => set({ progress }),
        () => set((s) => ({ progress: s.progress ?? {} })),
      ),
      trackProgress(recordProgress, (podcastId, episodeId) =>
        isDone(getState().progress?.[podcastId], episodeId),
      ),
    ];
    setResumePoint((song) =>
      song.podcast ? resumeAt(song, getState().progress?.[song.podcast.id]) : 0,
    );
    return () => {
      stops.forEach((stop) => stop());
      setResumePoint(null);
      set(EMPTY_PODCASTS);
    };
  }, [uid]);
}
