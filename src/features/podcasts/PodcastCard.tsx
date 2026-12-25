import { NavLink } from 'react-router-dom';
import type { Podcast, PodcastProgress } from '@/types/podcast';
import { PodcastCover } from './PodcastCover';
import { isStarted, podcastSize } from './progress';
import { SeriesProgress } from './SeriesProgress';

interface PodcastCardProps {
  podcast: Podcast;
  progress: PodcastProgress | undefined;
  /** Shared by the signed-in user: their own copy in Discover also has an owner. */
  mine: boolean;
}

/** Grid card. */
export function PodcastCard({ podcast, progress, mine }: PodcastCardProps) {
  return (
    <NavLink to={`/podcast/${podcast.id}`} className="group/card block">
      <PodcastCover podcast={podcast} />
      <span className="mt-2 block truncate font-medium underline-offset-3 group-hover/card:underline">
        {podcast.title}
      </span>
      <span className="block truncate text-xs text-muted">
        {mine ? 'You' : podcast.owner?.name}, {podcastSize(podcast)}
        {!podcast.isPublic && ', private'}
      </span>
      {isStarted(podcast, progress) && (
        <SeriesProgress podcast={podcast} progress={progress} className="mt-2 h-1" />
      )}
    </NavLink>
  );
}
