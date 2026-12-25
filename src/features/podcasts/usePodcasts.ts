import { useMemo } from 'react';
import type { Podcast, PodcastProgress } from '@/types/podcast';
import { isFinished, isStarted } from './progress';
import { listenable, usePodcastStore } from './podcastStore';

/** Progress by podcast id; empty until it has loaded. */
const NO_PROGRESS: Record<string, PodcastProgress> = {};
const newestFirst = (a: Podcast, b: Podcast) => b.addedAtMs - a.addedAtMs;

/** Podcasts the user can listen to: their own, then friends'. */
export function useListenable(): Podcast[] {
  const own = usePodcastStore((s) => s.own);
  const shared = usePodcastStore((s) => s.shared);
  const uid = usePodcastStore((s) => s.uid);
  return useMemo(() => listenable({ own, shared, uid }), [own, shared, uid]);
}

/** Podcasts the user can listen to, and how far they are in them. */
export function usePodcasts() {
  const state = usePodcastStore();
  const { own, shared, progress } = state;
  const lists = useMemo(() => {
    const all = listenable(state).sort(newestFirst);
    const filled = all.filter((p) => p.episodes.length > 0);
    return {
      mine: all.filter((p) => !p.owner),
      friends: filled.filter((p) => p.owner),
      /** Started and not finished, the one heard last first. */
      continuing: filled
        .filter((p) => isStarted(p, progress?.[p.id]) && !isFinished(p, progress?.[p.id]))
        .sort(
          (a, b) => (progress?.[b.id]?.updatedAtMs ?? 0) - (progress?.[a.id]?.updatedAtMs ?? 0),
        ),
    };
  }, [state, progress]);
  return {
    ...lists,
    progress: progress ?? NO_PROGRESS,
    loading: own === null || shared === null,
    error: state.ownError || state.sharedError,
  };
}
