import { Podcast as PodcastIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { SearchField } from '@/components/SearchField';
import { Segmented } from '@/components/Segmented';
import { Spinner } from '@/components/Spinner';
import { normalizeText } from '@/lib/keywords';
import type { PodcastKind } from '@/types/podcast';
import { PodcastGrid } from './PodcastGrid';
import { usePodcastStore } from './podcastStore';

type Filter = 'all' | PodcastKind;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'series', label: 'Series' },
  { id: 'single', label: 'Single episodes' },
];

/** Podcasts that are shared, the user's own included, newest first. */
export function DiscoverPodcastsTab() {
  const shared = usePodcastStore((s) => s.shared);
  const error = usePodcastStore((s) => s.sharedError);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Filter>('all');

  const visible = useMemo(() => {
    const words = normalizeText(query).split(' ').filter(Boolean);
    return (shared ?? []).filter((p) => {
      const text = normalizeText(`${p.title} ${p.description ?? ''} ${p.owner?.name ?? ''}`);
      return (kind === 'all' || p.kind === kind) && words.every((w) => text.includes(w));
    });
  }, [shared, query, kind]);

  if (shared === null) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading shared podcasts" />
      </div>
    );
  }
  if (shared.length === 0) {
    return (
      <EmptyState
        icon={<PodcastIcon />}
        title={error ? "Couldn't load shared podcasts" : 'No shared podcasts yet'}
        description={
          error
            ? "Check your connection. Shared podcasts will appear once you're back online."
            : 'Open one of your podcasts and choose Share with friends, and it shows up here.'
        }
      />
    );
  }
  return (
    <div className="pb-7">
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-6">
        <SearchField
          label="Find a shared podcast"
          value={query}
          onChange={setQuery}
          placeholder="Podcast or friend"
          className="flex-[1_1_10rem] md:max-w-80"
        />
        <Segmented label="Kind" value={kind} onChange={setKind} options={FILTERS} />
      </div>
      {visible.length === 0 ? (
        <p className="px-4 py-7 text-center text-muted">
          {query ? `No shared podcasts match “${query}”.` : 'No podcasts here yet.'}
        </p>
      ) : (
        <PodcastGrid podcasts={visible} />
      )}
    </div>
  );
}
