import { Mic2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { cardGridClass } from '@/components/cardGrid';
import { EmptyState } from '@/components/EmptyState';
import { SearchField } from '@/components/SearchField';
import { Spinner } from '@/components/Spinner';
import { PlaylistCover } from '@/features/playlists/PlaylistCover';
import { normalizeText } from '@/lib/keywords';
import { groupArtists } from './artists';
import { usePublicSongs } from './usePublicSongs';

/** Artists with public songs, grouped from the songs' artist tags. */
export function DiscoverArtistsTab() {
  const { songs, loading, error } = usePublicSongs();
  const [query, setQuery] = useState('');

  const artists = useMemo(() => groupArtists(songs), [songs]);
  const visible = useMemo(() => {
    const words = normalizeText(query).split(' ').filter(Boolean);
    return artists.filter((a) => words.every((w) => a.key.includes(w)));
  }, [artists, query]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading artists" />
      </div>
    );
  }
  if (error) {
    return (
      <EmptyState
        icon={<Mic2 />}
        title="Couldn't load artists"
        description="Check your connection. Artists will appear once you're back online."
      />
    );
  }
  if (artists.length === 0) {
    return (
      <EmptyState
        icon={<Mic2 />}
        title="No artists yet"
        description="Artists appear here once friends share songs that have an artist in their info."
      />
    );
  }

  return (
    <div className="pb-7">
      <div className="px-4 pb-3 md:px-6">
        <SearchField
          label="Find an artist"
          value={query}
          onChange={setQuery}
          placeholder="Artist"
          className="md:max-w-80"
        />
      </div>

      {visible.length === 0 ? (
        <p className="px-4 py-7 text-center text-muted">No artists match “{query}”.</p>
      ) : (
        <ul className={cardGridClass}>
          {visible.map((artist) => (
            <li key={artist.key}>
              <NavLink
                to={`/discover/artist/${encodeURIComponent(artist.key)}`}
                className="group/card block"
              >
                <PlaylistCover
                  coverUrl={null}
                  songs={artist.songs}
                  seed={artist.key}
                  className="w-full"
                />
                <p className="mt-2 truncate font-medium underline-offset-3 group-hover/card:underline">
                  {artist.name}
                </p>
                <p className="truncate text-xs text-muted">
                  {artist.songs.length} {artist.songs.length === 1 ? 'song' : 'songs'}
                </p>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
