import type { Episode, PodcastProgress } from '@/types/podcast';
import { timeLabel } from './progress';
import { useLiveProgress } from './useLiveProgress';

interface EpisodeTimeProps {
  episode: Episode;
  progress: PodcastProgress | undefined;
}

/** "31 min" or "12 min left". Counts down while the episode plays. */
export function EpisodeTime({ episode, progress }: EpisodeTimeProps) {
  return <>{timeLabel(episode, useLiveProgress(episode.id, progress))}</>;
}
