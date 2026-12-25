import clsx from 'clsx';
import type { Podcast, PodcastProgress } from '@/types/podcast';
import { EpisodeProgressBar } from './EpisodeProgressBar';

interface SeriesProgressProps {
  podcast: Podcast;
  progress: PodcastProgress | undefined;
  className?: string;
}

/** One bar per part, as wide as the part is long. */
export function SeriesProgress({ podcast, progress, className }: SeriesProgressProps) {
  return (
    <span className={clsx('flex gap-[3px]', className ?? 'h-1')}>
      {podcast.episodes.map((e) => (
        <EpisodeProgressBar
          key={e.id}
          episode={e}
          progress={progress}
          grow={Math.max(1, e.durationSec)}
          className="h-full"
        />
      ))}
    </span>
  );
}
