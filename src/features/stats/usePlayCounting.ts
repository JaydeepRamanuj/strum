import { useEffect } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { setPlayCountedHandler } from '@/features/player/playerStore';
import { recordPlay } from './playStatsApi';
import { recordTrendingPlay } from './trendingApi';

/**
 * Mount once inside the signed-in layout. Saves a play for the signed-in user each time the
 * player says a song has been listened to long enough. A public song also counts towards
 * everyone's Trending, without saying who played it. The two are saved separately, so one can fail
 * alone. Failures (offline, rules) are ignored: a missed count isn't worth interrupting the music.
 */
export function usePlayCounting(): void {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!uid) return;
    setPlayCountedHandler((song) => {
      // Podcasts keep their own progress; these lists are about music.
      if (song.podcast) return;
      recordPlay(uid, song.id).catch(() => undefined);
      if (song.isPublic) recordTrendingPlay(song.id).catch(() => undefined);
    });
    return () => setPlayCountedHandler(null);
  }, [uid]);
}
