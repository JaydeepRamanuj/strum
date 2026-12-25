import { History } from 'lucide-react';
import { usePlayerStore } from '@/features/player/playerStore';
import { formatTimeAgo } from '@/lib/formatters';
import type { PlaySource } from '@/types/player';
import { PlayedSongList } from './PlayedSongList';
import { resolveRecent } from './recentlyPlayed';
import { StatsTab } from './StatsTab';
import { usePlayStats } from './usePlayStats';

const SOURCE: PlaySource = { type: 'recent', name: 'Recently played' };

/** The last 30 songs the user listened to, newest first. */
export function RecentlyPlayedTab() {
  const { stats, playable, readAtMs, loading, error } = usePlayStats('lastPlayedAt');
  const recent = resolveRecent(stats, playable);

  return (
    <StatsTab
      caption="Only you can see this"
      icon={<History />}
      loading={loading}
      error={error}
      empty={recent.length === 0}
      emptyTitle="Nothing played yet"
      emptyDescription="Songs you listen to for 30 seconds or more will show up here."
      onPlayAll={() =>
        usePlayerStore.getState().playList(
          recent.map((r) => r.song),
          0,
          SOURCE,
        )
      }
    >
      <PlayedSongList
        songs={recent.map(({ song, playedAtMs }) => ({
          song,
          trailing: formatTimeAgo(playedAtMs, readAtMs),
        }))}
        source={SOURCE}
      />
    </StatsTab>
  );
}
