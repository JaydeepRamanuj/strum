import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { usePlayableSongs } from '@/features/discover/usePublicSongs';
import type { Song } from '@/types/song';
import { subscribePlayStats, type PlayStat, type PlayStatOrder } from './playStatsApi';

export interface PlayStatsState {
  stats: PlayStat[];
  /** Songs the stats can resolve to: the user's library plus friends' public songs. */
  playable: Song[];
  /** When the stats last changed, for "5 min ago" labels. */
  readAtMs: number;
  loading: boolean;
  error: Error | null;
}

const NO_STATS: PlayStat[] = [];

/** The signed-in user's own play counts. Only they can read them. */
export function usePlayStats(order: PlayStatOrder): PlayStatsState {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { songs: playable, loading: songsLoading } = usePlayableSongs();
  const [data, setData] = useState<{
    stats: PlayStat[];
    readAtMs: number;
    error: Error | null;
  } | null>(null);

  useEffect(() => {
    if (!uid) return;
    return subscribePlayStats(
      uid,
      order,
      (stats) => setData({ stats, readAtMs: Date.now(), error: null }),
      (error) =>
        setData((prev) => ({ stats: prev?.stats ?? [], readAtMs: prev?.readAtMs ?? 0, error })),
    );
  }, [uid, order]);

  return {
    stats: data?.stats ?? NO_STATS,
    playable,
    readAtMs: data?.readAtMs ?? 0,
    error: data?.error ?? null,
    loading: (data === null && !!uid) || songsLoading,
  };
}
