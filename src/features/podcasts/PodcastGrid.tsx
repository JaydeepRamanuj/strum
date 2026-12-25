import { cardGridClass } from '@/components/cardGrid';
import type { Podcast } from '@/types/podcast';
import { PodcastCard } from './PodcastCard';
import { usePodcastStore } from './podcastStore';

export function PodcastGrid({ podcasts }: { podcasts: Podcast[] }) {
  const uid = usePodcastStore((s) => s.uid);
  const progress = usePodcastStore((s) => s.progress);
  return (
    <ul className={cardGridClass}>
      {podcasts.map((podcast) => (
        <li key={podcast.id}>
          <PodcastCard
            podcast={podcast}
            progress={progress?.[podcast.id]}
            mine={!podcast.owner || podcast.owner.uid === uid}
          />
        </li>
      ))}
    </ul>
  );
}
