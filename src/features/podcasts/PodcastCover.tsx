import clsx from 'clsx';
import { Podcast as PodcastIcon } from 'lucide-react';
import { Cover } from '@/components/Cover';
import type { Podcast } from '@/types/podcast';

interface PodcastCoverProps {
  podcast: Pick<Podcast, 'id' | 'kind' | 'coverUrl'>;
  /** Next to text, as in a list or a menu. */
  small?: boolean;
  className?: string;
}

/** A podcast's cover. A series looks like a stack, so it can be told from a single episode. */
export function PodcastCover({ podcast, small = false, className }: PodcastCoverProps) {
  const sheet = clsx('absolute', small ? 'h-3 rounded-t-[3px]' : 'h-7.5 rounded-t-[7px]');
  return (
    <div className={clsx('relative shrink-0', small ? 'pt-[5px]' : 'pt-[9px]', className)}>
      {podcast.kind === 'series' && (
        <>
          <span
            aria-hidden
            className={clsx(
              sheet,
              'inset-x-[13%] top-0 bg-[color-mix(in_oklab,var(--p-fg)_16%,var(--p-bg))]',
            )}
          />
          <span
            aria-hidden
            className={clsx(
              sheet,
              'inset-x-[6.5%] bg-[color-mix(in_oklab,var(--p-fg)_30%,var(--p-bg))]',
              small ? 'top-[2.5px]' : 'top-1',
            )}
          />
        </>
      )}
      <Cover
        src={podcast.coverUrl}
        seed={podcast.id}
        icon={PodcastIcon}
        rounded={small ? 'sm' : 'md'}
        className="w-full"
      />
    </div>
  );
}
