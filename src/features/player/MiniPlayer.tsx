import { Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { IconButton } from '@/components/IconButton';
import { episodeLine } from '@/features/podcasts/episodeSongs';
import { SongCover } from './SongCover';
import { usePlayerStore } from './playerStore';
import { Waveform } from './Waveform';

/** Mobile (<md) mini-player above the tab bar. Tap it to open Now Playing. */
export function MiniPlayer() {
  const song = usePlayerStore((s) => s.queue[s.index] ?? null);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const needsTap = usePlayerStore((s) => s.needsTap);
  const positionSec = usePlayerStore((s) => s.positionSec);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const roomName = usePlayerStore((s) => (s.roomId !== null ? s.source?.name : undefined));
  const { togglePlay } = usePlayerStore.getState();

  if (!song) return null;

  return (
    <div className="flex h-mini shrink-0 items-center gap-2 border-t border-border bg-surface pr-2.5 pl-4 md:hidden">
      <Link
        to="/now-playing"
        aria-label={`Open now playing: ${song.title}`}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <SongCover song={song} className="size-9.5" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{song.title}</p>
          <p className="truncate text-xs text-muted">
            {needsTap
              ? 'Tap play to start'
              : [song.podcast ? episodeLine(song) : song.artist, roomName]
                  .filter(Boolean)
                  .join(' · ')}
          </p>
        </div>
        <Waveform
          songId={song.id}
          bars={22}
          progress={durationSec > 0 ? positionSec / durationSec : 0}
          className="h-6.5 w-22 shrink-0"
        />
      </Link>
      <IconButton
        label={isPlaying ? 'Pause' : 'Play'}
        size="lg"
        className="text-fg!"
        icon={
          isPlaying ? (
            <Pause className="size-5 fill-current" />
          ) : (
            <Play className="size-5 fill-current" />
          )
        }
        onClick={togglePlay}
      />
    </div>
  );
}
