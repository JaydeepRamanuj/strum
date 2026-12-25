import { Plus, Podcast as PodcastIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Spinner';
import { PodcastGrid } from './PodcastGrid';
import { usePodcastStore } from './podcastStore';
import { usePodcasts } from './usePodcasts';

/** The Podcasts view of Library: the user's own. */
export function LibraryPodcasts() {
  const navigate = useNavigate();
  const { mine } = usePodcasts();
  const loading = usePodcastStore((s) => s.own === null);
  const error = usePodcastStore((s) => s.ownError);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading podcasts" />
      </div>
    );
  }
  if (mine.length === 0) {
    return error ? (
      <EmptyState
        icon={<PodcastIcon />}
        title="Couldn't load your podcasts"
        description="Check your connection. Your podcasts will appear once you're back online."
      />
    ) : (
      <EmptyState
        icon={<PodcastIcon />}
        title="No podcasts yet"
        description="Upload a series in parts, or a single episode. Keep it to yourself or share it with friends."
        action={
          <Button onClick={() => navigate('/podcasts/upload')}>
            <Plus aria-hidden />
            New podcast
          </Button>
        }
      />
    );
  }
  return (
    <div className="pb-7">
      <PodcastGrid podcasts={mine} />
    </div>
  );
}
