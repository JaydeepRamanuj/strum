import { CloudOff, Download, Play, Shuffle, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { ConfirmModal } from '@/components/ConfirmModal';
import { EmptyState } from '@/components/EmptyState';
import { SectionHeading } from '@/components/SectionHeading';
import { useAuth } from '@/features/auth/useAuth';
import { isOwnSong } from '@/features/discover/publicSongs';
import { SongList } from '@/features/library/SongList';
import { SongRow } from '@/features/library/SongRow';
import { useSongActions } from '@/features/library/useSongActions';
import { usePlayerStore } from '@/features/player/playerStore';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import { formatBytes } from '@/lib/formatters';
import { DownloadedEpisodes } from './DownloadedEpisodes';
import {
  countOf,
  downloadedBytes,
  downloadedPodcasts,
  downloadedSongs,
  useDownloadsStore,
} from './downloadsStore';
import { playDownloads } from './playDownloads';

/** Library's Downloads view: songs and episodes saved on this device. They play without a connection. */
export function DownloadsList() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const online = useOnlineStatus();
  const entries = useDownloadsStore((s) => s.entries);
  const activeCount = useDownloadsStore((s) => Object.keys(s.progress).length);
  const songs = useMemo(() => downloadedSongs(entries), [entries]);
  const podcasts = useMemo(() => downloadedPodcasts(entries), [entries]);
  const episodeCount = podcasts.flat().length;
  const bytes = useMemo(() => downloadedBytes(entries), [entries]);
  const currentId = usePlayerStore((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const actions = useSongActions();
  const [confirmClear, setConfirmClear] = useState(false);

  const playSongs = songs.length > 0 && (
    <>
      <Button size="sm" onClick={() => playDownloads({ shuffle: false })}>
        <Play className="fill-current" aria-hidden />
        Play all
      </Button>
      <Button variant="secondary" size="sm" onClick={() => playDownloads({ shuffle: true })}>
        <Shuffle aria-hidden />
        Shuffle
      </Button>
    </>
  );

  return (
    <>
      {activeCount > 0 && (
        <p role="status" className="flex items-center gap-2 px-4 pb-3 text-muted md:px-6">
          <Download className="size-4 animate-pulse text-accent" aria-hidden />
          {activeCount} {activeCount === 1 ? 'download' : 'downloads'} in progress…
        </p>
      )}

      {songs.length + episodeCount === 0 ? (
        <EmptyState
          icon={online ? <Download /> : <CloudOff />}
          title="No downloads yet"
          description={
            online
              ? 'Open the menu of a song, playlist or podcast and tap Download. Downloads stay on this device and play offline.'
              : 'You’re offline. Next time you’re connected, download songs and podcasts from their menu to listen without a connection.'
          }
        />
      ) : (
        <div className="pb-7">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3.5 md:px-6">
            <p className="text-muted">
              {[
                songs.length > 0 && countOf(songs.length, 'song'),
                episodeCount > 0 && countOf(episodeCount, 'episode'),
              ]
                .filter(Boolean)
                .join(' and ')}
              , {formatBytes(bytes)} on this device. They play without a connection.
            </p>
            <div className="flex flex-wrap gap-2">
              {episodeCount === 0 && playSongs}
              <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)}>
                <Trash2 aria-hidden />
                Remove all
              </Button>
            </div>
          </div>
          {episodeCount > 0 && (
            <section aria-labelledby="downloaded-podcasts">
              <SectionHeading id="downloaded-podcasts">Podcasts</SectionHeading>
              <DownloadedEpisodes podcasts={podcasts} />
            </section>
          )}
          {episodeCount > 0 && songs.length > 0 && (
            <SectionHeading action={<span className="flex gap-2">{playSongs}</span>}>
              Songs
            </SectionHeading>
          )}
          {songs.length > 0 && (
            <SongList>
              {songs.map((song, i) => {
                const mine = isOwnSong(song, uid);
                return (
                  <SongRow
                    key={song.id}
                    song={song}
                    selectMode={false}
                    selected={false}
                    isCurrent={song.id === currentId}
                    isPlaying={isPlaying}
                    onToggleSelected={() => undefined}
                    onPlay={() => playDownloads({ startIndex: i })}
                    onPlayNext={() => usePlayerStore.getState().playNext(song)}
                    onAddToQueue={() => usePlayerStore.getState().addToQueue(song)}
                    onAddToPlaylist={() => actions.addToPlaylist([song.id])}
                    byline={
                      song.owner && !mine ? { verb: 'Shared by', name: song.owner.name } : undefined
                    }
                  />
                );
              })}
            </SongList>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Remove all downloads?"
        description="Only the copies on this device are removed. You'll need a connection to play them again."
        confirmLabel="Remove all"
        onConfirm={() => useDownloadsStore.getState().removeAll()}
      />
      {actions.dialogs}
    </>
  );
}
