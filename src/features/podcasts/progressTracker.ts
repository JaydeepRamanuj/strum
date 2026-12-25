import { usePlayerStore, type PlayerState } from '@/features/player/playerStore';
import type { EpisodeProgress } from '@/types/podcast';
import type { Song } from '@/types/song';
import { FINISHED_WITHIN_SEC } from './progress';

/** While an episode plays, its place is saved this often. */
export const SAVE_EVERY_MS = 15_000;

type Save = (podcastId: string, episodeId: string, entry: EpisodeProgress) => void;

interface Tracked {
  song: Song;
  positionSec: number;
  durationSec: number;
  playing: boolean;
  /** Null until it has played: an episode put back after a reload isn't news. */
  savedAt: number | null;
  saved: string;
}

/**
 * Follows the player and saves how far the current episode is: when it starts, pauses, finishes or
 * makes way for another, when the app is hidden, and every 15 s. Returns the function that stops it.
 */
export function trackProgress(
  save: Save,
  isDone: (podcastId: string, episodeId: string) => boolean,
): () => void {
  let current: Tracked | null = null;

  const flush = () => {
    const podcast = current?.song.podcast;
    if (!current || !podcast) return;
    const { song, positionSec, durationSec } = current;
    const atEnd = durationSec > 0 && durationSec - positionSec <= FINISHED_WITHIN_SEC;
    const entry = {
      positionSec: Math.floor(positionSec),
      done: atEnd || isDone(podcast.id, song.id),
    };
    current.savedAt = Date.now();
    const key = `${entry.positionSec}|${entry.done}`;
    if (key === current.saved) return;
    current.saved = key;
    save(podcast.id, song.id, entry);
  };

  const follow = (s: PlayerState) => {
    const song = s.roomId === null ? s.queue[s.index] : undefined;
    if (current && current.song.id !== song?.id) {
      if (current.savedAt !== null) flush();
      current = null;
    }
    if (!song?.podcast) return;
    const before = current;
    current = {
      song,
      positionSec: s.positionSec,
      durationSec: s.durationSec,
      playing: s.isPlaying,
      savedAt: before?.savedAt ?? null,
      saved: before?.saved ?? '',
    };
    if (current.savedAt === null) {
      if (s.isPlaying) flush();
      return;
    }
    const endsNow =
      s.durationSec > 0 &&
      s.durationSec - s.positionSec <= FINISHED_WITHIN_SEC &&
      !current.saved.endsWith('true');
    const paused = before?.playing && !s.isPlaying;
    if (endsNow || paused || Date.now() - current.savedAt >= SAVE_EVERY_MS) flush();
  };

  const onHide = () => {
    if (current?.savedAt != null) flush();
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') onHide();
  };

  const unsubscribe = usePlayerStore.subscribe(follow);
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    unsubscribe();
    window.removeEventListener('pagehide', onHide);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
