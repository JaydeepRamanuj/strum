import clsx from 'clsx';
import type { Episode, PodcastProgress } from '@/types/podcast';
import { heardFraction } from './progress';
import { useLiveProgress } from './useLiveProgress';

interface EpisodeProgressBarProps {
  episode: Episode;
  progress: PodcastProgress | undefined;
  /** Share of the line, when several bars stand side by side. */
  grow?: number;
  className?: string;
}

/** How much of an episode has been heard. Moves while it plays. */
export function EpisodeProgressBar({
  episode,
  progress,
  grow,
  className,
}: EpisodeProgressBarProps) {
  const heard = heardFraction(episode, useLiveProgress(episode.id, progress));
  return (
    <span
      aria-hidden
      className={clsx('block min-w-[3px] overflow-hidden rounded-xs bg-border', className)}
      style={grow === undefined ? undefined : { flexGrow: grow, flexBasis: 0 }}
    >
      <span className="block h-full bg-accent" style={{ width: `${heard * 100}%` }} />
    </span>
  );
}
