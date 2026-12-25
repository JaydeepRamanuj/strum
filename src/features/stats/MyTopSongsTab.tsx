import { TrendingUp } from 'lucide-react';
import { usePlayerStore } from '@/features/player/playerStore';
import type { PlaySource } from '@/types/player';
import { PlayedSongList } from './PlayedSongList';
import { StatsTab } from './StatsTab';
import { playsLabel, resolveTopSongs } from './topSongs';
import { usePlayStats } from './usePlayStats';

const SOURCE: PlaySource = { type: 'top', name: 'My top songs' };

/** The user's 10 most played songs, all time. */
export function MyTopSongsTab() {
  const { stats, playable, loading, error } = usePlayStats('count');
  const top = resolveTopSongs(stats, playable);

  return (
    <StatsTab
      caption="Your most played, all time"
      icon={<TrendingUp />}
      loading={loading}
      error={error}
      empty={top.length === 0}
      emptyTitle="No top songs yet"
      emptyDescription="Play a song for 30 seconds and it starts counting. Your most played songs will show up here."
      onPlayAll={() =>
        usePlayerStore.getState().playList(
          top.map((t) => t.song),
          0,
          SOURCE,
        )
      }
    >
      <PlayedSongList
        songs={top.map(({ song, count }) => ({ song, trailing: playsLabel(count) }))}
        source={SOURCE}
        ranked
      />
    </StatsTab>
  );
}
