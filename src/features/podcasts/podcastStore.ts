import { create } from 'zustand';
import type { EpisodeProgress, Podcast, PodcastProgress } from '@/types/podcast';
import { replaceProgress, saveEpisodeProgress } from './podcastApi';

export interface PodcastState {
  uid: string | null;
  /** The user's own podcasts, deleted ones included. Null until loaded. */
  own: Podcast[] | null;
  /** Every shared podcast, the user's own included. Null until loaded. */
  shared: Podcast[] | null;
  ownError: boolean;
  sharedError: boolean;
  /** By podcast id. Null until loaded. */
  progress: Record<string, PodcastProgress> | null;
}

export const EMPTY_PODCASTS: PodcastState = {
  uid: null,
  own: null,
  shared: null,
  ownError: false,
  sharedError: false,
  progress: null,
};

/**
 * Podcasts and progress, kept up to date by `usePodcastSession`. A store rather than hooks of their
 * own, because the player needs them outside React.
 */
export const usePodcastStore = create<PodcastState>(() => EMPTY_PODCASTS);

const get = usePodcastStore.getState;

/** The user's own podcasts (not deleted), then friends' shared ones. */
export function listenable({
  own,
  shared,
  uid,
}: Pick<PodcastState, 'own' | 'shared' | 'uid'>): Podcast[] {
  return [
    ...(own ?? []).filter((p) => !p.deleted),
    ...(shared ?? []).filter((p) => p.owner?.uid !== uid),
  ];
}

export const findPodcast = (id: string | undefined, state = get()): Podcast | undefined =>
  listenable(state).find((p) => p.id === id);

function setLocal(podcastId: string, next: PodcastProgress | null): void {
  const progress = { ...get().progress };
  if (next) progress[podcastId] = next;
  else delete progress[podcastId];
  usePodcastStore.setState({ progress });
}

/**
 * Saves how far an episode is. Shown at once; a failed write is ignored, because the next one a few
 * seconds later carries the same information.
 */
export function recordProgress(podcastId: string, episodeId: string, entry: EpisodeProgress): void {
  const { uid, progress } = get();
  if (!uid) return;
  const before = progress?.[podcastId];
  setLocal(podcastId, {
    lastEpisodeId: episodeId,
    episodes: { ...before?.episodes, [episodeId]: entry },
    updatedAtMs: Date.now(),
  });
  saveEpisodeProgress(uid, podcastId, episodeId, entry).catch(() => undefined);
}

/** Marks episodes as finished or not. Either way they start from 0:00 next time. */
export async function markEpisodes(
  podcastId: string,
  episodeIds: string[],
  done: boolean,
): Promise<void> {
  const { uid, progress } = get();
  if (!uid) return;
  const before = progress?.[podcastId];
  const next: PodcastProgress = {
    lastEpisodeId: before?.lastEpisodeId ?? null,
    episodes: {
      ...before?.episodes,
      ...Object.fromEntries(episodeIds.map((id) => [id, { positionSec: 0, done }])),
    },
    updatedAtMs: Date.now(),
  };
  setLocal(podcastId, next);
  await replaceProgress(uid, podcastId, next);
}

/** Forgets the progress of a whole podcast. */
export async function startOver(podcastId: string): Promise<void> {
  const { uid } = get();
  if (!uid) return;
  setLocal(podcastId, null);
  await replaceProgress(uid, podcastId, null);
}
