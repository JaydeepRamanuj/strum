import { Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { IconButton } from '@/components/IconButton';
import { usePlayerStore } from '@/features/player/playerStore';
import type { Podcast } from '@/types/podcast';
import { EpisodeProgressBar } from './EpisodeProgressBar';
import { EpisodeTime } from './EpisodeTime';
import { loadedEpisodeId, playEpisode } from './playPodcast';
import { PodcastCover } from './PodcastCover';
import { usePodcastStore } from './podcastStore';
import { nextEpisode } from './progress';

/** Podcasts the user is in the middle of, each with the episode to carry on with. */
export function ContinueList({ podcasts }: { podcasts: Podcast[] }) {
  const progress = usePodcastStore((s) => s.progress);
  const loaded = usePlayerStore(loadedEpisodeId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  return (
    <ul className="grid grid-cols-1 border-b border-border @min-[41rem]/main:grid-cols-2">
      {podcasts.map((podcast) => {
        const own = progress?.[podcast.id];
        // While one of its episodes is loaded, that is the one to show.
        const episode = podcast.episodes.find((e) => e.id === loaded) ?? nextEpisode(podcast, own);
        if (!episode) return null;
        const playing = isPlaying && loaded === episode.id;
        const part = podcast.episodes.indexOf(episode) + 1;
        return (
          <li
            key={podcast.id}
            className="flex min-h-19.5 items-center gap-3 border-t border-border px-4 py-2.5 md:px-6"
          >
            <Link
              to={`/podcast/${podcast.id}`}
              className="flex min-w-0 flex-1 items-center gap-3.5"
            >
              <PodcastCover podcast={podcast} small className="w-11.5" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{episode.title}</span>
                <span className="block truncate text-xs text-muted">
                  {podcast.kind === 'series'
                    ? `${podcast.title}, part ${part} of ${podcast.episodes.length}`
                    : (podcast.owner?.name ?? 'You')}
                </span>
                <span className="mt-1.5 flex items-center gap-2.5">
                  <EpisodeProgressBar
                    episode={episode}
                    progress={own}
                    className="h-1 max-w-45 flex-1"
                  />
                  <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                    <EpisodeTime episode={episode} progress={own} />
                  </span>
                </span>
              </span>
            </Link>
            <IconButton
              label={`${playing ? 'Pause' : 'Play'} ${episode.title}`}
              className="border border-border text-fg!"
              icon={
                playing ? (
                  <Pause className="size-4.5 fill-current" />
                ) : (
                  <Play className="size-4.5 fill-current" />
                )
              }
              onClick={() => playEpisode(podcast, episode.id)}
            />
          </li>
        );
      })}
    </ul>
  );
}
