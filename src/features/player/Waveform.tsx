import clsx from 'clsx';
import { memo, useMemo, type CSSProperties } from 'react';
import { decodeWave, toBars } from './waveform';
import { useWaveformStore } from './waveformStore';

interface WaveformProps {
  songId: string;
  /** How many bars to draw: about one for every four pixels of width. */
  bars: number;
  /** Played part, 0–1. */
  progress: number;
  className?: string;
}

const STEP = 4;
const HEIGHT = 40;

const Bars = memo(function Bars({ heights, className }: { heights: number[]; className: string }) {
  const d = heights
    .map((h, i) => {
      const half = Math.max(0.6, h * (HEIGHT / 2 - 1.2));
      return `M${i * STEP + 1.2} ${(HEIGHT / 2 - half).toFixed(1)}v${(half * 2).toFixed(1)}`;
    })
    .join('');
  return (
    <svg
      viewBox={`0 0 ${heights.length * STEP - 1.6} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={clsx('absolute inset-0 size-full', className)}
    >
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
});

/** A song's waveform with the played part coloured. A plain bar until this device has the song's waveform. */
export function Waveform({ songId, bars, progress, className }: WaveformProps) {
  const wave = useWaveformStore((s) => s.waves[songId]);
  const heights = useMemo(() => (wave ? toBars(decodeWave(wave), bars) : null), [wave, bars]);
  const played = `${(Math.min(1, Math.max(0, progress)) * 100).toFixed(2)}%`;

  return (
    <span
      aria-hidden
      className={clsx('relative block', className)}
      style={{ '--played': played } as CSSProperties}
    >
      {heights ? (
        <>
          <Bars heights={heights} className="text-wave" />
          <Bars
            heights={heights}
            className="text-accent [clip-path:inset(0_calc(100%-var(--played))_0_0)]"
          />
        </>
      ) : (
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-wave">
          <span className="block h-full w-(--played) bg-accent" />
        </span>
      )}
    </span>
  );
}
