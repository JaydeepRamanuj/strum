import { useAuth } from '@/features/auth/useAuth';
import { isOwnSong } from '@/features/discover/publicSongs';
import { SongList } from '@/features/library/SongList';
import { SongRow } from '@/features/library/SongRow';
import { useSongActions } from '@/features/library/useSongActions';
import { useSongVisibility } from '@/features/library/useSongVisibility';
import { usePlayerStore } from '@/features/player/playerStore';
import type { PlaySource } from '@/types/player';
import type { Song } from '@/types/song';

interface PlayedSongListProps {
  songs: { song: Song; trailing: string }[];
  source: PlaySource;
  ranked?: boolean;
}

/** Rows for the user's own stats: their library songs mixed with friends' public songs. */
export function PlayedSongList({ songs: items, source, ranked }: PlayedSongListProps) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const currentId = usePlayerStore((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const actions = useSongActions();
  const { setPublic } = useSongVisibility();
  const songs = items.map((i) => i.song);

  return (
    <>
      <SongList trailing={ranked ? 'Plays' : 'Played'} lead={ranked}>
        {items.map(({ song, trailing }, i) => {
          const mine = isOwnSong(song, uid);
          return (
            <SongRow
              key={song.id}
              song={song}
              rank={ranked ? i + 1 : undefined}
              trailing={trailing}
              selectMode={false}
              selected={false}
              isCurrent={song.id === currentId}
              isPlaying={isPlaying}
              onToggleSelected={() => undefined}
              onPlay={() => usePlayerStore.getState().playList(songs, i, source)}
              onPlayNext={() => usePlayerStore.getState().playNext(song)}
              onAddToQueue={() => usePlayerStore.getState().addToQueue(song)}
              onAddToPlaylist={() => actions.addToPlaylist([song.id])}
              onEdit={mine ? actions.editSong : undefined}
              onTogglePublic={mine ? () => void setPublic([song], !song.isPublic) : undefined}
              byline={
                song.owner && !mine ? { verb: 'Shared by', name: song.owner.name } : undefined
              }
            />
          );
        })}
      </SongList>
      {actions.dialogs}
    </>
  );
}
