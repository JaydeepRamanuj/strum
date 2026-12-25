import { Compass } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { SearchField } from '@/components/SearchField';
import { Segmented } from '@/components/Segmented';
import { Select } from '@/components/Select';
import { Spinner } from '@/components/Spinner';
import { useAuth } from '@/features/auth/useAuth';
import { DiscoverSongList } from './DiscoverSongList';
import {
  DISCOVER_SORT_LABELS,
  DISCOVER_SOURCE,
  discoverSongs,
  type DiscoverFilter,
  type DiscoverSort,
} from './publicSongs';
import { usePublicSongs } from './usePublicSongs';

const FILTERS: { id: DiscoverFilter; label: string }[] = [
  { id: 'everyone', label: 'Everyone' },
  { id: 'others', label: 'Friends' },
  { id: 'mine', label: 'Mine' },
];

/**
 * Songs that any Strum user made public. Anyone can play, queue and add them to their own
 * playlists. The owner can edit it or make it private again; an admin can edit anyone's.
 */
export function DiscoverSongsTab() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { songs, loading, error } = usePublicSongs();

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<DiscoverSort>('recent');
  const [filter, setFilter] = useState<DiscoverFilter>('everyone');

  const visible = useMemo(
    () => discoverSongs(songs, { query, sort, filter, uid }),
    [songs, query, sort, filter, uid],
  );

  return (
    <>
      {loading && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading shared songs" />
        </div>
      )}

      {!loading && error && (
        <EmptyState
          icon={<Compass />}
          title="Couldn't load Discover"
          description="Check your connection. Shared songs will appear once you're back online."
        />
      )}

      {!loading && !error && songs.length === 0 && (
        <EmptyState
          icon={<Compass />}
          title="Nothing shared yet"
          description="Make a song public from your Library (⋮ → Make public) and your friends can find it here."
        />
      )}

      {!loading && !error && songs.length > 0 && (
        <div className="pb-7">
          <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-6">
            <SearchField
              label="Filter shared songs"
              value={query}
              onChange={setQuery}
              placeholder="Song, artist or friend"
              className="flex-[1_1_10rem] md:max-w-80"
            />
            <Select
              label="Sort by"
              value={sort}
              onChange={setSort}
              options={(Object.keys(DISCOVER_SORT_LABELS) as DiscoverSort[]).map((key) => ({
                value: key,
                label: DISCOVER_SORT_LABELS[key],
              }))}
            />
            <Segmented label="Shared by" value={filter} onChange={setFilter} options={FILTERS} />
          </div>

          {visible.length === 0 ? (
            <p className="px-4 py-7 text-center text-muted">
              {query ? `No shared songs match “${query}”.` : 'No songs here yet.'}
            </p>
          ) : (
            <DiscoverSongList songs={visible} source={DISCOVER_SOURCE} />
          )}
        </div>
      )}
    </>
  );
}
