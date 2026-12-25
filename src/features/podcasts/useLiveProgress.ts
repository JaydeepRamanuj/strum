import { useMemo } from 'react';
import { usePlayerStore } from '@/features/player/playerStore';
import type { PodcastProgress } from '@/types/podcast';

/** The saved progress, with the player's position for the episode that is loaded right now. */
export function useLiveProgress(
  episodeId: string,
  progress: PodcastProgress | undefined,
): PodcastProgress | undefined {
  const position = usePlayerStore((s) =>
    s.roomId === null && s.queue[s.index]?.id === episodeId ? Math.floor(s.positionSec) : null,
  );
  return useMemo(() => {
    if (position === null) return progress;
    const done = progress?.episodes[episodeId]?.done ?? false;
    return {
      lastEpisodeId: progress?.lastEpisodeId ?? null,
      updatedAtMs: progress?.updatedAtMs ?? 0,
      episodes: { ...progress?.episodes, [episodeId]: { positionSec: position, done } },
    };
  }, [episodeId, position, progress]);
}
