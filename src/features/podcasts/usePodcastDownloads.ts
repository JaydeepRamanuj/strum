import { useDownloadsStore } from '@/features/offline/downloadsStore';
import type { Podcast } from '@/types/podcast';

/** How much of a podcast is on this device. */
export function usePodcastDownloads(podcast: Podcast): { saved: number; downloading: boolean } {
  const saved = useDownloadsStore((s) => podcast.episodes.filter((e) => s.entries[e.id]).length);
  const downloading = useDownloadsStore((s) =>
    podcast.episodes.some((e) => s.progress[e.id] !== undefined),
  );
  return { saved, downloading };
}
