import { Link } from 'react-router-dom';
import { SectionHeading } from '@/components/SectionHeading';
import { ContinueList } from './ContinueList';
import { PodcastGrid } from './PodcastGrid';
import { usePodcasts } from './usePodcasts';

const CONTINUE_COUNT = 2;
const NEW_COUNT = 4;

/** Home: podcasts to carry on with, or else the newest ones. Nothing when there are none. */
export function HomePodcasts() {
  const { mine, friends, continuing } = usePodcasts();
  const inProgress = continuing.length > 0;
  const newest = [...friends, ...mine].slice(0, NEW_COUNT);
  if (!inProgress && newest.length === 0) return null;

  return (
    <section aria-labelledby="podcasts-heading">
      <SectionHeading
        id="podcasts-heading"
        action={
          <Link to="/podcasts" className="font-medium text-fg underline-offset-4 hover:underline">
            All podcasts
          </Link>
        }
      >
        {inProgress ? 'Continue listening' : 'Podcasts'}
      </SectionHeading>
      {inProgress ? (
        <ContinueList podcasts={continuing.slice(0, CONTINUE_COUNT)} />
      ) : (
        <PodcastGrid podcasts={newest} />
      )}
    </section>
  );
}
