import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Segmented } from '@/components/Segmented';
import { DiscoverPodcastsTab } from '@/features/podcasts/DiscoverPodcastsTab';
import { DiscoverArtistsTab } from './DiscoverArtistsTab';
import { DiscoverPlaylistsTab } from './DiscoverPlaylistsTab';
import { DiscoverSongsTab } from './DiscoverSongsTab';

type Tab = 'songs' | 'playlists' | 'podcasts' | 'artists';

const TABS: { id: Tab; label: string }[] = [
  { id: 'songs', label: 'Songs' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'podcasts', label: 'Podcasts' },
  { id: 'artists', label: 'Artists' },
];

const isTab = (value: string | null): value is Tab => TABS.some((t) => t.id === value);

/** Everything friends shared: songs, playlists, podcasts and artists (grouped from the songs). */
export function DiscoverPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: Tab = isTab(requested) ? requested : 'songs';

  return (
    <>
      <PageHeader title="Discover" subtitle="Songs, playlists and podcasts your friends shared" />

      <div className="px-4 pb-3.5 md:px-6">
        <Segmented
          tabs
          label="Discover"
          value={tab}
          onChange={(id) => setParams(id === 'songs' ? {} : { tab: id }, { replace: true })}
          options={TABS}
        />
      </div>

      <div role="tabpanel">
        {tab === 'songs' && <DiscoverSongsTab />}
        {tab === 'playlists' && <DiscoverPlaylistsTab />}
        {tab === 'podcasts' && <DiscoverPodcastsTab />}
        {tab === 'artists' && <DiscoverArtistsTab />}
      </div>
    </>
  );
}
