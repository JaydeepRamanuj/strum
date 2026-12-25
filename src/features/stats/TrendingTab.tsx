import { TrendingUp } from 'lucide-react';
import { DiscoverSongList } from '@/features/discover/DiscoverSongList';
import { usePlayerStore } from '@/features/player/playerStore';
import type { PlaySource } from '@/types/player';
import { StatsTab } from './StatsTab';
import { playsLabel } from './topSongs';
import { useTrending } from './useTrending';

const SOURCE: PlaySource = { type: 'trending', name: 'Trending' };

/** The 20 public songs everyone played most in the last 7 days. */
export function TrendingTab() {
  const { trending, loading, error } = useTrending();
  const songs = trending.map((t) => t.song);
  const counts = new Map(trending.map((t) => [t.song.id, t.count]));

  return (
    <StatsTab
      caption="Most played by everyone in the last 7 days"
      icon={<TrendingUp />}
      loading={loading}
      error={error}
      empty={songs.length === 0}
      emptyTitle="Nothing trending yet"
      emptyDescription="Songs shared in Discover show up here once someone plays them for 30 seconds."
      onPlayAll={() => usePlayerStore.getState().playList(songs, 0, SOURCE)}
    >
      <DiscoverSongList
        songs={songs}
        source={SOURCE}
        ranked
        trailing={(song) => playsLabel(counts.get(song.id) ?? 0)}
      />
    </StatsTab>
  );
}
