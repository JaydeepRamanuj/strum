import { ListMusic } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cardGridClass } from '@/components/cardGrid';
import { EmptyState } from '@/components/EmptyState';
import { SearchField } from '@/components/SearchField';
import { Spinner } from '@/components/Spinner';
import { useAuth } from '@/features/auth/useAuth';
import { DiscoverPlaylistCard } from './DiscoverPlaylistCard';
import { discoverPlaylists } from './publicPlaylists';
import { usePins } from './usePins';
import { usePublicPlaylists } from './usePublicPlaylists';
import { usePublicSongs } from './usePublicSongs';

/** Playlists friends made public, newest first. */
export function DiscoverPlaylistsTab() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { playlists, loading: playlistsLoading, error } = usePublicPlaylists();
  const { songs, loading: songsLoading } = usePublicSongs();
  const { pinnedIds, togglePin } = usePins();
  const [query, setQuery] = useState('');

  const visible = useMemo(
    () => discoverPlaylists(playlists, songs, { query, filter: 'everyone', uid }),
    [playlists, songs, query, uid],
  );
  const loading = playlistsLoading || songsLoading;

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading shared playlists" />
      </div>
    );
  }
  if (error) {
    return (
      <EmptyState
        icon={<ListMusic />}
        title="Couldn't load shared playlists"
        description="Check your connection. Shared playlists will appear once you're back online."
      />
    );
  }
  if (playlists.length === 0) {
    return (
      <EmptyState
        icon={<ListMusic />}
        title="No public playlists yet"
        description="Open one of your playlists, choose ⋮ → Make public, and your friends can find it here."
      />
    );
  }

  return (
    <div className="pb-7">
      <div className="px-4 pb-3 md:px-6">
        <SearchField
          label="Find a shared playlist"
          value={query}
          onChange={setQuery}
          placeholder="Playlist or friend"
          className="md:max-w-80"
        />
      </div>

      {visible.length === 0 ? (
        <p className="px-4 py-7 text-center text-muted">
          {query ? `No shared playlists match “${query}”.` : 'No playlists here yet.'}
        </p>
      ) : (
        <ul className={cardGridClass}>
          {visible.map((item) => (
            <li key={item.playlist.id}>
              <DiscoverPlaylistCard
                item={item}
                mine={item.playlist.ownerUid === uid}
                pinned={pinnedIds.includes(item.playlist.id)}
                onTogglePin={() => togglePin(item.playlist)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
