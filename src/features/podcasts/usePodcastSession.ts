import { useEffect } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { setResumePoint, usePlayerStore } from '@/features/player/playerStore';
import { showWaves } from '@/features/player/waveformStore';
import type { Podcast } from '@/types/podcast';
import { episodeSongs } from './episodeSongs';
import { subscribePodcasts, subscribeProgress, subscribePublicPodcasts } from './podcastApi';
import {
  EMPTY_PODCASTS,
  findPodcast,
  listenable,
  recordProgress,
  usePodcastStore,
} from './podcastStore';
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
    // The player and the downloads follow changes; the waveforms that came along are drawn.
    const changed = (podcasts: Podcast[]) => {
      showWaves(
        Object.fromEntries(
          podcasts.flatMap((p) => p.episodes.flatMap((e) => (e.wave ? [[e.id, e.wave]] : []))),
        ),
      );
      useDownloadsStore.getState().refreshInfo(listenable(getState()).flatMap(episodeSongs));
      const { queue, index, syncEpisodes } = usePlayerStore.getState();
      const playing = findPodcast(queue[index]?.podcast?.id);
      if (playing) syncEpisodes(episodeSongs(playing));
    };
    // A list that can't load counts as empty, so nothing waits for it.
    const stops = [
      subscribePodcasts(
        uid,
        (own) => {
          set({ own, ownError: false });
          changed(own);
        },
        () => set((s) => ({ own: s.own ?? [], ownError: true })),
      ),
      subscribePublicPodcasts(
        (shared) => {
          set({ shared, sharedError: false });
          changed(shared);
        },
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
