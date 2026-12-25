import { Mic2, Play, Shuffle } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { CollectionHeader } from '@/components/CollectionHeader';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Spinner';
import { usePlayerStore } from '@/features/player/playerStore';
import { PlaylistCover } from '@/features/playlists/PlaylistCover';
import { totalDurationSec } from '@/features/playlists/resolvePlaylistSongs';
import { formatTotalDuration } from '@/lib/formatters';
import { groupArtists, songsByArtist } from './artists';
import { DiscoverSongList } from './DiscoverSongList';
import { DISCOVER_SOURCE } from './publicSongs';
import { usePublicSongs } from './usePublicSongs';

/** All public songs by one artist (matched on the artist tag). */
export function DiscoverArtistPage() {
  const { key: encoded = '' } = useParams<{ key: string }>();
  const key = decodeURIComponent(encoded);
  const navigate = useNavigate();
  const { songs: publicSongs, loading } = usePublicSongs();

  const songs = useMemo(() => songsByArtist(key, publicSongs), [key, publicSongs]);
  const name = useMemo(
    () => groupArtists(songs).find((a) => a.key === key)?.name ?? key,
    [songs, key],
  );
  const source = { ...DISCOVER_SOURCE, name };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Loading artist" />
      </div>
    );
  }

  if (songs.length === 0) {
    return (
      <EmptyState
        icon={<Mic2 />}
        title="No public songs by this artist"
        description="Their songs may have been made private."
        action={
          <Button variant="secondary" onClick={() => navigate('/discover?tab=artists')}>
            Back to Discover
          </Button>
        }
      />
    );
  }

  const play = (shuffle: boolean) => {
    const store = usePlayerStore.getState();
    if (shuffle && !store.shuffle) store.toggleShuffle();
    usePlayerStore.getState().playList(songs, 0, source);
  };

  return (
    <div className="pb-7">
      <BackLink to="/discover?tab=artists">Discover</BackLink>
      <CollectionHeader
        image={<PlaylistCover coverUrl={null} songs={songs} seed={key} className="w-37 md:w-43" />}
        kind="Artist"
        title={name}
        meta={`${songs.length} ${songs.length === 1 ? 'song' : 'songs'} shared by friends, ${formatTotalDuration(totalDurationSec(songs))}`}
        actions={
          <>
            <Button onClick={() => play(false)}>
              <Play className="fill-current" aria-hidden />
              Play
            </Button>
            <Button variant="secondary" onClick={() => play(true)}>
              <Shuffle aria-hidden />
              Shuffle
            </Button>
          </>
        }
      />
      <DiscoverSongList songs={songs} source={source} />
    </div>
  );
}
