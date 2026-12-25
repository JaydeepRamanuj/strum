import type { Song } from '@/types/song';
import type { PlayStat } from './playStatsApi';

/** The Recently played tab shows this many. */
export const RECENT_COUNT = 30;

export interface RecentSong {
  song: Song;
  playedAtMs: number;
}

/** Songs the user played last that can still be played, newest first. A song appears once. */
export function resolveRecent(
  stats: PlayStat[],
  playable: Song[],
  limit: number = RECENT_COUNT,
): RecentSong[] {
  const byId = new Map(playable.map((s) => [s.id, s]));
  return stats
    .flatMap(({ songId, lastPlayedAtMs }) => {
      const song = byId.get(songId);
      return song ? [{ song, playedAtMs: lastPlayedAtMs }] : [];
    })
    .sort((a, b) => b.playedAtMs - a.playedAtMs)
    .slice(0, limit);
}
