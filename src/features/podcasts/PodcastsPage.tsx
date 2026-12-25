import { Plus, Podcast as PodcastIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { SectionHeading } from '@/components/SectionHeading';
import { Spinner } from '@/components/Spinner';
import { ContinueList } from './ContinueList';
import { PodcastGrid } from './PodcastGrid';
import { usePodcasts } from './usePodcasts';

/** Everything to learn from: what the user is in the middle of, their own podcasts, and friends'. */
export function PodcastsPage() {
  const navigate = useNavigate();
  const { mine, friends, continuing, loading, error } = usePodcasts();
  const create = (
    <Button onClick={() => navigate('/podcasts/upload')}>
      <Plus aria-hidden />
      New podcast
    </Button>
  );
  const none = mine.length + friends.length === 0;

  return (
    <div className="pb-7">
      <PageHeader
        title="Podcasts"
        subtitle="Series and single episodes to learn from"
        actions={!loading && (!none || error) && create}
      />
      {loading && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading podcasts" />
        </div>
      )}
      {!loading && error && (
        <p role="alert" className="px-4 pb-3 text-muted md:px-6">
          Some podcasts couldn't load. Check your connection.
        </p>
      )}
      {!loading && none && !error && (
        <EmptyState
          icon={<PodcastIcon />}
          title="No podcasts yet"
          description="Upload a series in parts, or a single episode. Keep it to yourself or share it with friends."
          action={create}
        />
      )}
      {continuing.length > 0 && (
        <section aria-labelledby="continue-heading">
          <SectionHeading id="continue-heading">Continue listening</SectionHeading>
          <ContinueList podcasts={continuing} />
        </section>
      )}
      {mine.length > 0 && (
        <section aria-labelledby="mine-heading">
          <SectionHeading id="mine-heading">Yours</SectionHeading>
          <PodcastGrid podcasts={mine} />
        </section>
      )}
      {friends.length > 0 && (
        <section aria-labelledby="friends-heading">
          <SectionHeading id="friends-heading">From friends</SectionHeading>
          <PodcastGrid podcasts={friends} />
        </section>
      )}
    </div>
  );
}
