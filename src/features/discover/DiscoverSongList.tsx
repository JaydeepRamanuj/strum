import { useAuth } from '@/features/auth/useAuth';
import { useIsAdmin } from '@/features/invites/useIsAdmin';
import { SongList } from '@/features/library/SongList';
import { SongRow, type Byline } from '@/features/library/SongRow';
import { useSongActions } from '@/features/library/useSongActions';
import { useSongVisibility } from '@/features/library/useSongVisibility';
import { usePlayerStore } from '@/features/player/playerStore';
import type { PlaySource } from '@/types/player';
import type { PublicSong } from './publicSongs';

interface DiscoverSongListProps {
  songs: PublicSong[];
  source: PlaySource;
  /** Numbers the rows (Trending). */
  ranked?: boolean;
  /** Text at the end of each row instead of the song's length, e.g. "12 plays". */
  trailing?: (song: PublicSong) => string;
  /** Bar next to `trailing`, 0–1. */
  share?: (song: PublicSong) => number;
  /** Replaces "Shared by …", e.g. for a song a friend added to a playlist. */
  byline?: (song: PublicSong) => Byline | undefined;
  /** Adds "Remove from playlist" to the rows it returns a function for. */
  onRemove?: (song: PublicSong) => (() => void) | undefined;
}

/**
 * Rows for public songs: play, queue and add to a playlist for everyone; edit and make private
 * for the owner; edit for an admin. Used by the Songs tab and by playlist and artist pages, and
 * by Trending.
 */
export function DiscoverSongList({
  songs,
  source,
  ranked,
  trailing,
  share,
  byline,
  onRemove,
}: DiscoverSongListProps) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const currentId = usePlayerStore((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const actions = useSongActions();
  const isAdmin = useIsAdmin() === true;
  const { setPublic } = useSongVisibility();

  return (
    <>
      <SongList
        by={byline ? 'From' : 'Shared by'}
        trailing={trailing ? 'Plays' : 'Length'}
        bars={!!share}
        lead={ranked}
      >
        {songs.map((song, i) => {
          const mine = song.owner.uid === uid;
          return (
            <SongRow
              key={song.id}
              song={song}
              rank={ranked ? i + 1 : undefined}
              trailing={trailing?.(song)}
              share={share?.(song)}
              selectMode={false}
              selected={false}
              isCurrent={song.id === currentId}
              isPlaying={isPlaying}
              onToggleSelected={() => undefined}
              onPlay={() => usePlayerStore.getState().playList(songs, i, source)}
              onPlayNext={() => usePlayerStore.getState().playNext(song)}
              onAddToQueue={() => usePlayerStore.getState().addToQueue(song)}
              onAddToPlaylist={() => actions.addToPlaylist([song.id])}
              onEdit={mine || isAdmin ? actions.editSong : undefined}
              onTogglePublic={mine ? () => void setPublic([song], false) : undefined}
              onRemoveFromPlaylist={onRemove?.(song)}
              byline={byline?.(song) ?? { verb: 'Shared by', name: mine ? 'You' : song.owner.name }}
            />
          );
        })}
      </SongList>
      {actions.dialogs}
    </>
  );
}
