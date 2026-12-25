import clsx from 'clsx';
import { formatDuration } from '@/lib/formatters';
import { usePlayerStore } from './playerStore';
import type { useSeek } from './useSeek';
import { Waveform } from './Waveform';

interface SeekBarProps {
  seek: ReturnType<typeof useSeek>;
  bars: number;
  className?: string;
}

/** The current song's waveform. Click or drag to move within the song. */
export function SeekBar({ seek, bars, className }: SeekBarProps) {
  const songId = usePlayerStore((s) => s.queue[s.index]?.id ?? '');
  const { positionSec, durationSec, inputProps } = seek;
  const progress = durationSec > 0 ? positionSec / durationSec : 0;

  return (
    <div className={clsx('group relative', className)}>
      <Waveform songId={songId} bars={bars} progress={progress} className="h-full" />
      {songId && (
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-y-[3px] w-0.5 -translate-x-1/2 rounded-full bg-fg group-has-enabled:group-hover:w-1"
          style={{ left: `${progress * 100}%` }}
        />
      )}
      <input
        type="range"
        aria-label="Seek"
        aria-valuetext={`${formatDuration(positionSec)} of ${formatDuration(durationSec)}`}
        {...inputProps}
        className="peer absolute inset-0 seek-input size-full"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-1 rounded-md outline-2 outline-transparent peer-focus-visible:outline-accent"
      />
    </div>
  );
}
