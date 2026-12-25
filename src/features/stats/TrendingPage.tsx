import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { MyTopSongsTab } from './MyTopSongsTab';
import { RecentlyPlayedTab } from './RecentlyPlayedTab';
import { TrendingTab } from './TrendingTab';

type Tab = 'everyone' | 'mine' | 'recent';

const TABS: { id: Tab; label: string }[] = [
  { id: 'everyone', label: 'Everyone' },
  { id: 'mine', label: 'My top songs' },
  { id: 'recent', label: 'Recently played' },
];

const isTab = (value: string | null): value is Tab => TABS.some((t) => t.id === value);

/** What the group plays most this week, plus the user's own top and recent songs. */
export function TrendingPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: Tab = isTab(requested) ? requested : 'everyone';

  return (
    <>
      <PageHeader title="Trending" />

      <div className="overflow-x-auto px-4 pb-3 md:px-8">
        <div
          role="tablist"
          aria-label="Trending"
          className="inline-flex rounded-full bg-surface-2 p-1"
        >
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setParams(id === 'everyone' ? {} : { tab: id }, { replace: true })}
              className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-4 ${
                tab === id ? 'bg-surface text-fg shadow' : 'text-muted hover:text-fg'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel">
        {tab === 'everyone' && <TrendingTab />}
        {tab === 'mine' && <MyTopSongsTab />}
        {tab === 'recent' && <RecentlyPlayedTab />}
      </div>
    </>
  );
}
