import { PanelRight, Volume2, VolumeX } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { IconButton } from '@/components/IconButton';
import { episodeLine } from '@/features/podcasts/episodeSongs';
import { formatDuration } from '@/lib/formatters';
import { PlaybackControls } from './PlaybackControls';
import { SongCover } from './SongCover';
import { SeekBar } from './SeekBar';
import { SpeedButton } from './SpeedButton';
import { usePlayerStore } from './playerStore';
import { useQueuePanel } from './useQueuePanel';
import { useSeek } from './useSeek';

/** Desktop (md+) player bar along the bottom of the window. */
export function PlayerBar() {
  const song = usePlayerStore((s) => s.queue[s.index] ?? null);
  const needsTap = usePlayerStore((s) => s.needsTap);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const [queueOpen, setQueueOpen] = useQueuePanel();
  const roomName = usePlayerStore((s) => (s.roomId !== null ? s.source?.name : undefined));
  const songLine =
    song && [song.podcast ? episodeLine(song) : song.artist, roomName].filter(Boolean).join(' · ');
  const { setVolume, toggleMute } = usePlayerStore.getState();
  const seek = useSeek();
  const level = muted ? 0 : volume;

  return (
    <footer className="hidden h-player shrink-0 items-center gap-3 border-t border-border bg-surface pr-3 pl-5 md:flex">
      <Link
        to="/now-playing"
        aria-label="Open now playing"
        className="flex w-50 min-w-0 shrink-0 items-center gap-3 rounded-lg"
      >
        <SongCover song={song} className="size-10.5" />
        <div className="min-w-0">
          <p className="truncate font-medium">{song?.title ?? 'Nothing playing'}</p>
          <p className="truncate text-xs text-muted">
            {needsTap ? 'Press play to start' : (songLine ?? 'Pick a song to start')}
          </p>
        </div>
      </Link>

      <PlaybackControls />
      <span className="w-10 shrink-0 text-right text-xs text-muted tabular-nums">
        {formatDuration(seek.positionSec)}
      </span>
      <SeekBar seek={seek} bars={170} className="h-8.5 min-w-0 flex-1" />
      <span className="w-10 shrink-0 text-xs text-muted tabular-nums">
        {formatDuration(seek.durationSec)}
      </span>

      <SpeedButton />
      <div className="hidden items-center lg:flex">
        <IconButton
          label={muted ? 'Unmute' : 'Mute'}
          size="sm"
          icon={muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          onClick={toggleMute}
        />
        <input
          type="range"
          aria-label="Volume"
          min={0}
          max={1}
          step={0.01}
          value={level}
          onChange={(e) => setVolume(Number(e.target.value))}
          style={{ '--v': `${level * 100}%` } as CSSProperties}
          className="volume-input h-4.5 w-19"
        />
      </div>
      <IconButton
        label={queueOpen ? 'Hide queue' : 'Show queue'}
        aria-pressed={queueOpen}
        className={queueOpen ? 'text-accent!' : undefined}
        icon={<PanelRight className="size-4.5" />}
        onClick={() => setQueueOpen(!queueOpen)}
      />
    </footer>
  );
}
