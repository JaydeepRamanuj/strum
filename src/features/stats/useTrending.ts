import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import type { PublicSong } from '@/features/discover/publicSongs';
import { usePublicSongs } from '@/features/discover/usePublicSongs';
import { resolveTrending, sumTrendingDays, type DayCounts, type TrendingSong } from './trending';
import { subscribeTrending } from './trendingApi';

export interface TrendingState {
  trending: TrendingSong<PublicSong>[];
  loading: boolean;
  error: Error | null;
  /** How often everyone played a public song in the last 7 days. */
  playsOf: (songId: string) => number;
}

/** The public songs everyone played most in the last 7 days. */
export function useTrending(): TrendingState {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { songs, loading: songsLoading, error: songsError } = usePublicSongs();
  const [data, setData] = useState<{ days: (DayCounts | null)[]; error: Error | null } | null>(
    null,
  );

  useEffect(() => {
    if (!uid) return;
    return subscribeTrending(
      (days) => setData({ days, error: null }),
      (error) => setData((prev) => ({ days: prev?.days ?? [], error })),
    );
  }, [uid]);

  const plays = useMemo(() => sumTrendingDays(data?.days ?? []), [data]);
  const trending = useMemo(() => resolveTrending(plays, songs), [plays, songs]);
  return {
    trending,
    playsOf: (songId) => plays.find((p) => p.songId === songId)?.count ?? 0,
    error: data?.error ?? songsError,
    loading: (data === null && !!uid) || songsLoading,
  };
}
