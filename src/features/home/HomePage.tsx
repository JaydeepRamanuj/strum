import { Download, House, Search, Shuffle, Upload } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { buttonClass } from '@/components/buttonStyles';
import { cardGridClass } from '@/components/cardGrid';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { SectionHeading } from '@/components/SectionHeading';
import { ProfileMenu } from '@/features/auth/ProfileMenu';
import { usePlayableSongs } from '@/features/discover/usePublicSongs';
import { SongList } from '@/features/library/SongList';
import { SongRow } from '@/features/library/SongRow';
import { useSongActions } from '@/features/library/useSongActions';
import { useSongs } from '@/features/library/useSongs';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { LIBRARY_SOURCE, usePlayerStore } from '@/features/player/playerStore';
import { PlaylistCard } from '@/features/playlists/PlaylistCard';
import { resolvePlaylistSongs } from '@/features/playlists/resolvePlaylistSongs';
import { usePlaylists } from '@/features/playlists/usePlaylists';
import { HomePodcasts } from '@/features/podcasts/HomePodcasts';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import { LiveRoomStrip } from '@/features/rooms/LiveRoomStrip';
import { useLiveRooms } from '@/features/rooms/useLiveRooms';
import { useQuickSearch } from '@/features/search/quickSearchStore';
import { TrendingBars } from '@/features/stats/TrendingBars';
import type { Playlist } from '@/types/playlist';

const RECENT_COUNT = 6;
const PLAYLIST_COUNT = 6;

const updatedMillis = (p: Playlist) => p.updatedAt?.toMillis() ?? 0;
const seeAll = 'font-medium text-fg hover:underline underline-offset-4';

/** Rooms that are live. On its own so that its clock doesn't redraw the whole page. */
function LiveRooms() {
  const rooms = useLiveRooms();
  return (
    <div>
      {rooms.map((live) => (
        <LiveRoomStrip key={live.room.id} {...live} />
      ))}
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const hasDownloads = useDownloadsStore((s) => Object.keys(s.entries).length > 0);
  const showSearch = useQuickSearch((s) => s.show);
  const { songs: library, loading: songsLoading } = useSongs();
  // Playlist cards may show friends' public songs too.
  const { songs: playable } = usePlayableSongs();
  const { playlists } = usePlaylists();
  const actions = useSongActions();
  const currentId = usePlayerStore((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const recent = useMemo(() => library.slice(0, RECENT_COUNT), [library]);
  const recentPlaylists = useMemo(
    () =>
      playlists
        .filter((p) => p.songIds.length > 0)
        .sort((a, b) => updatedMillis(b) - updatedMillis(a))
        .slice(0, PLAYLIST_COUNT),
    [playlists],
  );

  const shuffleLibrary = () => {
    const store = usePlayerStore.getState();
    if (!store.shuffle) store.toggleShuffle();
    usePlayerStore.getState().playList(library, 0, LIBRARY_SOURCE);
  };
  const empty = !songsLoading && library.length === 0;

  return (
    <div className="pb-7">
      {/* Phones: search and the account in one line instead of a title. */}
      <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-3 md:hidden">
        <button
          type="button"
          onClick={showSearch}
          className="flex h-10 flex-1 items-center gap-2.5 rounded-[9px] border border-border bg-surface px-3 text-left text-muted"
        >
          <Search className="size-4" aria-hidden />
          Search or jump to
        </button>
        <ProfileMenu />
      </div>
      <div className="max-md:sr-only">
        <PageHeader
          title="Home"
          actions={
            !empty && (
              <Button
                variant="secondary"
                className="max-md:hidden"
                disabled={library.length === 0}
                onClick={shuffleLibrary}
              >
                <Shuffle aria-hidden />
                Shuffle my library
              </Button>
            )
          }
        />
      </div>

      {online && <LiveRooms />}

      {!online && hasDownloads && (
        <div className="mx-4 mt-3.5 flex items-center gap-3 rounded-[10px] border border-border p-3 md:mx-6">
          <Download className="size-4.5 shrink-0 text-accent" aria-hidden />
          <p className="min-w-0 flex-1">
            <span className="block font-medium">Downloads</span>
            <span className="block text-xs text-muted">
              You're offline. These songs still play.
            </span>
          </p>
          <Link to="/library?view=downloads" className={buttonClass('secondary', 'sm')}>
            Open
          </Link>
        </div>
      )}

      <HomePodcasts />

      {empty ? (
        <EmptyState
          icon={<House />}
          title="Welcome to Strum"
          description="Upload some songs to start your library. Playlists and recent songs will show up here."
          action={
            <Button onClick={() => navigate('/upload')}>
              <Upload aria-hidden />
              Upload songs
            </Button>
          }
        />
      ) : (
        <div className="@min-[54rem]/main:grid @min-[54rem]/main:grid-cols-[minmax(0,1.75fr)_minmax(17.5rem,1fr)]">
          <section aria-labelledby="recent-heading">
            <SectionHeading
              id="recent-heading"
              action={
                <>
                  <button
                    type="button"
                    className={`${seeAll} md:hidden`}
                    disabled={library.length === 0}
                    onClick={shuffleLibrary}
                  >
                    Shuffle library
                  </button>
                  <Link to="/library" className={`${seeAll} max-md:hidden`}>
                    See all
                  </Link>
                </>
              }
            >
              Recently added
            </SectionHeading>
            <SongList plain>
              {recent.map((song, i) => (
                <SongRow
                  key={song.id}
                  song={song}
                  selectMode={false}
                  selected={false}
                  isCurrent={song.id === currentId}
                  isPlaying={isPlaying}
                  onToggleSelected={() => undefined}
                  onPlay={() => usePlayerStore.getState().playList(recent, i, LIBRARY_SOURCE)}
                  onPlayNext={() => usePlayerStore.getState().playNext(song)}
                  onAddToQueue={() => usePlayerStore.getState().addToQueue(song)}
                  onEdit={actions.editSong}
                  onDelete={actions.deleteSong}
                  onTogglePublic={() => actions.togglePublic(song)}
                  onAddToPlaylist={() => actions.addToPlaylist([song.id])}
                />
              ))}
            </SongList>
          </section>

          <section
            aria-labelledby="trending-heading"
            className="border-border @min-[54rem]/main:border-l"
          >
            <SectionHeading
              id="trending-heading"
              action={
                <Link to="/trending" className={seeAll}>
                  See all
                </Link>
              }
            >
              Trending this week
            </SectionHeading>
            <TrendingBars />
          </section>
        </div>
      )}

      {recentPlaylists.length > 0 && (
        <section aria-labelledby="playlists-heading">
          <SectionHeading
            id="playlists-heading"
            action={
              <Link to="/library?view=playlists" className={seeAll}>
                See all
              </Link>
            }
          >
            Your playlists
          </SectionHeading>
          <ul className={cardGridClass}>
            {recentPlaylists.map((playlist) => (
              <li key={playlist.id}>
                <PlaylistCard
                  playlist={playlist}
                  songs={resolvePlaylistSongs(playlist.songIds, playable)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {actions.dialogs}
    </div>
  );
}
