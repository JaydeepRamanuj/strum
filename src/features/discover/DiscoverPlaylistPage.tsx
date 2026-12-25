import { ListMusic, CopyPlus, Pin, PinOff, Play, Plus, Shuffle, UsersRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { buttonClass } from '@/components/buttonStyles';
import { CollectionHeader } from '@/components/CollectionHeader';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Spinner';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { usePlayerStore } from '@/features/player/playerStore';
import { AddSongsDialog } from '@/features/playlists/AddSongsDialog';
import { addSongs, createPlaylist, removeContribution } from '@/features/playlists/playlistApi';
import { PlaylistCover } from '@/features/playlists/PlaylistCover';
import { resolvePlaylistSongs, totalDurationSec } from '@/features/playlists/resolvePlaylistSongs';
import { friendlyError } from '@/lib/errors';
import { formatTotalDuration } from '@/lib/formatters';
import { DiscoverSongList } from './DiscoverSongList';
import { DISCOVER_SOURCE, type PublicSong } from './publicSongs';
import { usePins } from './usePins';
import { usePublicPlaylists } from './usePublicPlaylists';
import { usePlayableSongs, usePublicSongs } from './usePublicSongs';

/**
 * A public playlist: play it, pin it, or save a copy to your own playlists. Read-only, unless its
 * owner lets friends add songs: then you can add songs and remove the ones you added.
 */
export function DiscoverPlaylistPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { playlists, loading: playlistsLoading } = usePublicPlaylists();
  const { songs: publicSongs, loading: songsLoading } = usePublicSongs();
  const { pinnedIds, togglePin } = usePins();
  const { songs: playable } = usePlayableSongs();
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);

  const playlist = playlists.find((p) => p.id === id);
  const songs = useMemo(
    () => (playlist ? (resolvePlaylistSongs(playlist.songIds, publicSongs) as PublicSong[]) : []),
    [playlist, publicSongs],
  );
  const source = { ...DISCOVER_SOURCE, name: playlist?.name ?? DISCOVER_SOURCE.name };

  if (playlistsLoading || songsLoading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Loading playlist" />
      </div>
    );
  }

  if (!playlist || songs.length === 0) {
    return (
      <EmptyState
        icon={<ListMusic />}
        title="This playlist isn't shared any more"
        description="Its owner made it private or deleted it."
        action={
          <Button variant="secondary" onClick={() => navigate('/discover?tab=playlists')}>
            Back to Discover
          </Button>
        }
      />
    );
  }

  const mine = playlist.ownerUid === uid;
  const pinned = pinnedIds.includes(playlist.id);
  const play = (shuffle: boolean) => {
    const store = usePlayerStore.getState();
    if (shuffle && !store.shuffle) store.toggleShuffle();
    usePlayerStore.getState().playList(songs, 0, source);
  };

  const save = async () => {
    if (!uid) return;
    setSaving(true);
    try {
      const newId = await createPlaylist(uid, playlist.name);
      await addSongs(
        uid,
        newId,
        songs.map((s) => s.id),
      );
      toast.success(`Saved “${playlist.name}” to your playlists`);
    } catch (err) {
      toast.error(friendlyError(err, "Couldn't save the playlist. Try again."));
    } finally {
      setSaving(false);
    }
  };

  const remove = (songId: string, title: string) => {
    removeContribution(playlist.ownerUid, playlist.id, songId)
      .then(() => toast.success(`Removed “${title}”`))
      .catch(() => toast.error("Couldn't remove that song. Try again."));
  };
  const canAdd = playlist.collaborative && !mine;

  const hidden = playlist.songIds.length - songs.length;

  return (
    <div className="pb-7">
      <BackLink to="/discover?tab=playlists">Discover</BackLink>
      <CollectionHeader
        image={
          <PlaylistCover
            coverUrl={playlist.coverUrl}
            songs={songs}
            seed={playlist.id}
            className="w-37 md:w-43"
          />
        }
        kind={playlist.collaborative ? 'Collaborative playlist' : 'Public playlist'}
        title={playlist.name}
        meta={`Shared by ${mine ? 'you' : playlist.ownerName}, ${songs.length} ${songs.length === 1 ? 'song' : 'songs'}, ${formatTotalDuration(totalDurationSec(songs))}`}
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
            {canAdd && (
              <Button variant="secondary" onClick={() => setAdding(true)}>
                <Plus aria-hidden />
                Add songs
              </Button>
            )}
            {mine ? (
              <Link to={`/playlist/${playlist.id}`} className={buttonClass('secondary')}>
                Manage in your playlists
              </Link>
            ) : (
              <>
                <Button variant="secondary" onClick={() => togglePin(playlist)}>
                  {pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
                  {pinned ? 'Unpin' : 'Pin'}
                </Button>
                <Button variant="secondary" onClick={() => void save()} disabled={saving}>
                  <CopyPlus aria-hidden />
                  Save a copy
                </Button>
              </>
            )}
          </>
        }
      >
        {playlist.collaborative && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs">
            <UsersRound className="size-4 shrink-0" aria-hidden />
            Friends can add songs
          </p>
        )}
        {hidden > 0 && (
          <p className="mt-1 text-xs">
            {hidden === 1
              ? '1 song is no longer public and is hidden.'
              : `${hidden} songs are no longer public and are hidden.`}
          </p>
        )}
        {playlist.description && (
          <p className="mt-2 max-w-[60ch] text-fg">{playlist.description}</p>
        )}
      </CollectionHeader>

      <DiscoverSongList
        songs={songs}
        source={source}
        byline={(song) => {
          const by = playlist.addedBy[song.id];
          return by && { verb: 'Added by', name: by.uid === uid ? 'You' : by.name };
        }}
        onRemove={(song) =>
          canAdd && playlist.addedBy[song.id]?.uid === uid
            ? () => remove(song.id, song.title)
            : undefined
        }
      />

      {adding && canAdd && (
        <AddSongsDialog playlist={playlist} library={playable} onClose={() => setAdding(false)} />
      )}
    </div>
  );
}
