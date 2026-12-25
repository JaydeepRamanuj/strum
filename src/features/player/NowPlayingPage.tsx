import { ChevronDown, ListMusic, ListPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { textLinkClass } from '@/components/fieldStyles';
import { IconButton } from '@/components/IconButton';
import { AddToPlaylistDialog } from '@/features/playlists/AddToPlaylistDialog';
import { episodeLine } from '@/features/podcasts/episodeSongs';
import { formatDuration } from '@/lib/formatters';
import { NowPlayingEpisode } from './NowPlayingEpisode';
import { PlaybackControls } from './PlaybackControls';
import { SeekBar } from './SeekBar';
import { SongCover } from './SongCover';
import { SongFacts } from './SongFacts';
import { SpeedButton } from './SpeedButton';
import { usePlayerStore } from './playerStore';
import { useQueuePanel } from './useQueuePanel';
import { useSeek } from './useSeek';

/** The current song, large. Fills the screen on phones; sits in the page area on wider screens. */
export function NowPlayingPage() {
  const navigate = useNavigate();
  const song = usePlayerStore((s) => s.queue[s.index] ?? null);
  const place = usePlayerStore((s) =>
    s.queue.length > 1 && s.roomId === null ? `, ${s.index + 1} of ${s.queue.length}` : '',
  );
  const podcast = song?.podcast;
  const source = usePlayerStore((s) => s.source);
  const roomId = usePlayerStore((s) => s.roomId);
  const needsTap = usePlayerStore((s) => s.needsTap);
  const [queueOpen, setQueueOpen] = useQueuePanel();
  const seek = useSeek();
  const [addingToPlaylist, setAddingToPlaylist] = useState(false);

  // Closed again for the next visit.
  useEffect(() => () => usePlayerStore.getState().setNowPlayingQueueOpen(false), []);

  return (
    <div className="mx-auto flex min-h-full max-w-[1100px] flex-col px-5 pt-[max(env(safe-area-inset-top),0.875rem)] pb-[max(env(safe-area-inset-bottom),1.625rem)] md:grid md:grid-cols-2 md:grid-rows-[auto_1fr] md:items-center md:gap-x-11 md:px-10 md:pb-10">
      <div className="-mx-2 flex items-center justify-between md:col-span-2">
        <IconButton
          label="Close player"
          size="lg"
          className="text-fg!"
          icon={<ChevronDown className="size-5.5" />}
          onClick={() => navigate(-1)}
        />
        <p className="min-w-0 truncate text-xs text-muted">
          {roomId
            ? `Live in ${source?.name ?? 'a room'}`
            : podcast
              ? podcast.kind === 'series'
                ? `Part ${podcast.part} of ${podcast.parts}`
                : 'Single episode'
              : `${source?.name ?? 'Now playing'}${place}`}
        </p>
        <IconButton
          label={queueOpen ? 'Hide queue' : 'Show queue'}
          size="lg"
          className="text-fg!"
          icon={<ListMusic className="size-5" />}
          onClick={() => setQueueOpen(!queueOpen)}
        />
      </div>

      <SongCover
        song={song}
        rounded="md"
        className="mx-auto mt-3 mb-5 w-full max-w-[min(100%,44dvh)] md:max-w-[min(100%,56dvh)]"
      />

      <div className="flex flex-1 flex-col md:block">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="line-clamp-2 text-2xl break-words md:text-[2.125rem]">
              {song?.title ?? 'Nothing playing'}
            </h1>
            <p className="mt-1 truncate text-[0.9375rem] text-muted">
              {!song ? (
                'Pick a song from your library'
              ) : needsTap ? (
                'Tap play to start'
              ) : podcast ? (
                <Link to={`/podcast/${podcast.id}`} className="underline-offset-3 hover:underline">
                  {podcast.kind === 'series' ? podcast.title : episodeLine(song)}
                </Link>
              ) : (
                [song.artist, song.album].filter(Boolean).join(', ')
              )}
            </p>
          </div>
          {podcast ? (
            <SpeedButton size="md" />
          ) : (
            <IconButton
              label="Add to playlist"
              size="lg"
              className="border border-border text-fg!"
              icon={<ListPlus className="size-5" />}
              disabled={!song}
              onClick={() => setAddingToPlaylist(true)}
            />
          )}
        </div>

        <SeekBar seek={seek} bars={78} className="mt-4.5 h-16" />
        <div className="mt-2 flex justify-between text-xs text-muted tabular-nums">
          <span>{formatDuration(seek.positionSec)}</span>
          <span>-{formatDuration(Math.max(0, seek.durationSec - seek.positionSec))}</span>
        </div>

        <div className="my-auto py-4 md:mx-auto md:max-w-95 md:py-5.5">
          <PlaybackControls size="lg" />
        </div>

        {roomId && (
          <p className="pb-3 text-center text-muted">
            The room picks the music.{' '}
            <Link to={`/rooms/${roomId}`} className={textLinkClass}>
              Open the room
            </Link>
          </p>
        )}
        {song && (podcast ? <NowPlayingEpisode song={song} /> : <SongFacts song={song} />)}
      </div>

      {addingToPlaylist && song && (
        <AddToPlaylistDialog songIds={[song.id]} onClose={() => setAddingToPlaylist(false)} />
      )}
    </div>
  );
}
