import clsx from 'clsx';
import { RotateCcw, RotateCw } from 'lucide-react';
import { IconButton } from '@/components/IconButton';
import { usePlayerStore } from './playerStore';

export const SKIP_SEC = 15;

interface SkipSecondsProps {
  direction: 'back' | 'forward';
  size: 'md' | 'lg';
}

/** Jumps 15 seconds back or forward within an episode. */
export function SkipSeconds({ direction, size }: SkipSecondsProps) {
  const big = size === 'lg';
  const Icon = direction === 'back' ? RotateCcw : RotateCw;
  const jump = () => {
    const { seek, positionSec } = usePlayerStore.getState();
    seek(positionSec + (direction === 'back' ? -SKIP_SEC : SKIP_SEC));
  };
  return (
    <IconButton
      label={direction === 'back' ? 'Back 15 seconds' : 'Forward 15 seconds'}
      size={big ? 'lg' : 'sm'}
      className="text-fg!"
      icon={
        <span className="relative grid place-items-center">
          <Icon className={big ? 'size-7' : 'size-5.5'} strokeWidth={1.75} />
          <span
            className={clsx(
              'absolute leading-none font-semibold tabular-nums',
              big ? 'text-[0.5625rem]' : 'text-[0.4375rem]',
            )}
          >
            15
          </span>
        </span>
      }
      onClick={jump}
    />
  );
}
