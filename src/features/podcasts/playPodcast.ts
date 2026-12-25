import { toast, useToastStore } from '@/components/toastStore';
import { usePlayerStore, type PlayerState } from '@/features/player/playerStore';
import { downloadedPodcasts, useDownloadsStore } from '@/features/offline/downloadsStore';
import type { Podcast } from '@/types/podcast';
import type { Song } from '@/types/song';
import { episodeSongs } from './episodeSongs';
import { findPodcast, markEpisodes, recordProgress, usePodcastStore } from './podcastStore';
import { isDone, skippedEpisode } from './progress';

const SKIPPED_TOAST_MS = 8000;
let skippedToast: number | null = null;

/** The episode loaded in the player (not one heard in a room). */
export const loadedEpisodeId = (s: PlayerState): string | null =>
  s.roomId === null && s.queue[s.index]?.podcast ? s.queue[s.index].id : null;

const progressOf = (podcast: Podcast) => usePodcastStore.getState().progress?.[podcast.id];

/**
 * Plays an episode from where it was left, followed by the parts after it; pauses or resumes it if it is
 * already loaded. Skipping ahead in a series offers the part that comes first; `quiet` leaves that to
 * the podcast's own page, which shows it in place.
 */
export function playEpisode(
  podcast: Podcast,
  episodeId: string,
  options: { quiet?: boolean } = {},
): void {
  const player = usePlayerStore.getState();
  if (skippedToast !== null) useToastStore.getState().dismiss(skippedToast);
  skippedToast = null;
  if (loadedEpisodeId(player) === episodeId) {
    player.togglePlay();
    return;
  }
  const at = podcast.episodes.findIndex((e) => e.id === episodeId);
  if (at < 0) return;
  const skipped = skippedEpisode(podcast, progressOf(podcast), episodeId);
  player.playList(episodeSongs(podcast), at, {
    type: 'podcast',
    id: podcast.id,
    name: podcast.title,
  });
  if (!skipped || options.quiet || !usePlayerStore.getState().isPlaying) return;
  const part = podcast.episodes.indexOf(skipped) + 1;
  skippedToast = toast.withAction(
    `Part ${part} comes before this one`,
    { label: `Play part ${part}`, onClick: () => playEpisode(podcast, skipped.id) },
    SKIPPED_TOAST_MS,
  );
}

/** Plays an episode from 0:00, whatever was heard of it. */
export function playFromStart(podcast: Podcast, episodeId: string): void {
  const player = usePlayerStore.getState();
  if (loadedEpisodeId(player) === episodeId) {
    player.seek(0);
    player.play();
    return;
  }
  recordProgress(podcast.id, episodeId, {
    positionSec: 0,
    done: isDone(progressOf(podcast), episodeId),
  });
  playEpisode(podcast, episodeId, { quiet: true });
}

/**
 * Plays an episode saved on this device, with the rest of its podcast after it. If the podcast (or this
 * part) was deleted or made private, only the saved parts are left to play.
 */
export function playDownloadedEpisode(song: Song): void {
  const { podcast } = song;
  if (!podcast) return;
  const live = findPodcast(podcast.id);
  if (live?.episodes.some((e) => e.id === song.id)) {
    playEpisode(live, song.id);
    return;
  }
  const player = usePlayerStore.getState();
  if (loadedEpisodeId(player) === song.id) {
    player.togglePlay();
    return;
  }
  const saved = downloadedPodcasts(useDownloadsStore.getState().entries).find((group) =>
    group.some((s) => s.id === song.id),
  ) ?? [song];
  player.playList(
    saved,
    saved.findIndex((s) => s.id === song.id),
    { type: 'podcast', id: podcast.id, name: podcast.title },
  );
}

/** Marks an episode as finished or not. Finishing the one that is playing moves on to the next part. */
export function setEpisodeDone(podcastId: string, episodeId: string, done: boolean): void {
  const player = usePlayerStore.getState();
  const loaded = loadedEpisodeId(player) === episodeId;
  if (loaded && done) player.seek(0);
  markEpisodes(podcastId, [episodeId], done).catch(() =>
    toast.error("Couldn't save that. Check your connection."),
  );
  if (!loaded || !done) return;
  if (player.isPlaying && player.index + 1 < player.queue.length) player.next();
  else player.pause();
}
