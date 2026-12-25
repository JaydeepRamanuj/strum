import clsx from 'clsx';
import { Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import { IconButton } from '@/components/IconButton';
import { usePlayerStore } from './playerStore';
import { SkipSeconds } from './SkipSeconds';

interface PlaybackControlsProps {
  /** `lg` is for the full-screen player. */
  size?: 'md' | 'lg';
}

export function PlaybackControls({ size = 'md' }: PlaybackControlsProps) {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const hasSong = usePlayerStore((s) => s.queue.length > 0);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  // In a room only play and pause work; the room's creator chooses the music.
  const inRoom = usePlayerStore((s) => s.roomId !== null);
  // Podcasts play in order: 15-second jumps take the place of shuffle and repeat.
  const podcast = usePlayerStore((s) => !!s.queue[s.index]?.podcast);
  const alone = usePlayerStore((s) => s.queue.length === 1);
  const isFirst = usePlayerStore((s) => s.index === 0);
  const isLast = usePlayerStore((s) => s.index === s.queue.length - 1);
  // Songs queued after a series: shuffling would mix up its parts.
  const hasPodcast = usePlayerStore((s) => s.queue.some((song) => song.podcast));
  const { togglePlay, next, prev, toggleShuffle, cycleRepeat } = usePlayerStore.getState();

  const big = size === 'lg';
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  const repeatLabel =
    repeat === 'off' ? 'Repeat off' : repeat === 'all' ? 'Repeat all' : 'Repeat one';

  const side = big ? 'size-4.5' : 'size-4';
  const skip = big ? 'size-6 fill-current' : 'size-[19px] fill-current';
  const locked = !hasSong || inRoom;

  return (
    <div
      className={clsx(
        'flex items-center',
        !big ? 'gap-0.5' : podcast && alone ? 'justify-center gap-6.5' : 'justify-between',
        // As wide as it is for songs, so that the seek bar beside it stays put.
        !big && podcast && 'min-w-48 justify-center',
      )}
    >
      {!podcast && (
        <IconButton
          label={shuffle ? 'Shuffle on' : 'Shuffle off'}
          aria-pressed={shuffle}
          size={big ? 'lg' : 'sm'}
          className={clsx(shuffle && 'text-accent!')}
          icon={<Shuffle className={side} />}
          onClick={toggleShuffle}
          disabled={locked || hasPodcast}
        />
      )}
      {!(podcast && alone) && (
        <IconButton
          label={podcast ? 'Previous part' : 'Previous'}
          size={big ? 'lg' : 'sm'}
          className="text-fg!"
          icon={<SkipBack className={skip} />}
          onClick={prev}
          disabled={locked || (podcast && isFirst)}
        />
      )}
      {podcast && <SkipSeconds direction="back" size={size} />}
      <button
        type="button"
        aria-label={isPlaying ? 'Pause' : 'Play'}
        title={isPlaying ? 'Pause' : 'Play'}
        onClick={togglePlay}
        disabled={!hasSong}
        className={clsx(
          'grid shrink-0 place-items-center bg-accent text-accent-fg transition-transform hover:brightness-108 active:scale-95 disabled:opacity-45',
          big ? 'h-13.5 w-17 rounded-[13px]' : 'mx-1.5 h-9.5 w-11 rounded-[9px]',
        )}
      >
        {isPlaying ? (
          <Pause className={clsx('fill-current', big ? 'size-6' : 'size-4.5')} aria-hidden />
        ) : (
          <Play className={clsx('fill-current', big ? 'size-6' : 'size-4.5')} aria-hidden />
        )}
      </button>
      {podcast && <SkipSeconds direction="forward" size={size} />}
      {!(podcast && alone) && (
        <IconButton
          label={podcast ? 'Next part' : 'Next'}
          size={big ? 'lg' : 'sm'}
          className="text-fg!"
          icon={<SkipForward className={skip} />}
          onClick={next}
          disabled={locked || (podcast && isLast)}
        />
      )}
      {!podcast && (
        <IconButton
          label={repeatLabel}
          size={big ? 'lg' : 'sm'}
          className={clsx(repeat !== 'off' && 'text-accent!')}
          icon={<RepeatIcon className={side} />}
          onClick={cycleRepeat}
          disabled={locked}
        />
      )}
    </div>
  );
}
