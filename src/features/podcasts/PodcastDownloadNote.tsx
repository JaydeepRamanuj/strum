import { Download } from 'lucide-react';
import type { Podcast } from '@/types/podcast';
import { usePodcastDownloads } from './usePodcastDownloads';

/** Says how much of a podcast is on this device. Nothing when none of it is. */
export function PodcastDownloadNote({ podcast }: { podcast: Podcast }) {
  const { saved, downloading } = usePodcastDownloads(podcast);
  if (saved === 0 && !downloading) return null;
  const parts = podcast.episodes.length;
  const count = `${saved} of ${parts} parts`;
  return (
    <p role="status" className="mt-1.5 flex items-center gap-1.5 text-xs">
      <Download className="size-3.5 shrink-0 text-accent" aria-hidden />
      {downloading
        ? parts > 1
          ? `Downloading, ${count} done`
          : 'Downloading…'
        : saved === parts
          ? 'Downloaded on this device'
          : `${count} downloaded`}
    </p>
  );
}
