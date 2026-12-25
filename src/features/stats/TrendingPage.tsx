import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Segmented } from '@/components/Segmented';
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

      <div className="[scrollbar-width:none] overflow-x-auto px-4 pb-3.5 md:px-6">
        <Segmented
          tabs
          label="Trending"
          value={tab}
          onChange={(id) => setParams(id === 'everyone' ? {} : { tab: id }, { replace: true })}
          options={TABS}
        />
      </div>

      <div role="tabpanel">
        {tab === 'everyone' && <TrendingTab />}
        {tab === 'mine' && <MyTopSongsTab />}
        {tab === 'recent' && <RecentlyPlayedTab />}
      </div>
    </>
  );
}
