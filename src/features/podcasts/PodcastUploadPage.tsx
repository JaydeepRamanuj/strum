import { useEffect, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { SwitchField } from '@/components/SwitchField';
import { useAuth } from '@/features/auth/useAuth';
import { ownerNameFor } from '@/features/discover/publicSongs';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import { UploadKind } from '@/features/upload/UploadKind';
import { KindPicker } from './KindPicker';
import { findPodcast, usePodcastStore } from './podcastStore';
import { canStart, isBusy, usePodcastUpload } from './podcastUpload';
import { UploadDetails } from './UploadDetails';
import { UploadParts } from './UploadParts';

interface SectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

function Section({ title, description, children }: SectionProps) {
  return (
    <section className="border-t border-border px-4 py-5.5 md:px-6 @min-[41rem]/main:grid @min-[41rem]/main:grid-cols-[minmax(0,11rem)_minmax(0,40rem)] @min-[41rem]/main:gap-8">
      <div className="mb-3.5">
        <h2 className="text-[1.0625rem]">{title}</h2>
        {description && <p className="mt-1.5 text-pretty text-muted">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Uploads a new podcast, or more parts for one of the user's series (`?to=<id>`). */
export function PodcastUploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requested = params.get('to');
  const online = useOnlineStatus();
  const form = usePodcastUpload();
  const busy = isBusy(form);
  // While something uploads, that is what the page shows, whatever address it was opened with.
  const targetId = busy ? form.target : requested;
  const series = usePodcastStore((s) => findPodcast(targetId ?? undefined, s));
  const adding = targetId !== null && !!series && !series.owner && series.kind === 'series';
  const isSeries = adding || form.kind === 'series';
  const back = adding ? `/podcast/${series.id}` : '/podcasts';

  const target = adding ? series.id : null;
  const { setTarget } = form;
  useEffect(() => setTarget(target), [setTarget, target]);

  const { files } = form;
  const progress = files.length
    ? Math.round(files.reduce((sum, f) => sum + f.progress, 0) / files.length)
    : 0;
  const tooBig = files.filter((f) => f.tooBig).length;
  const hint = () => {
    if (busy) return 'You can leave this page. The upload carries on while Strum stays open.';
    if (files.length === 0) return 'Add some audio to continue.';
    if (tooBig > 0)
      return `Remove or replace the ${tooBig === 1 ? 'file that is' : 'files that are'} too big.`;
    if (!adding && !form.title.trim()) return 'Give it a title to continue.';
    return '';
  };
  const label = () => {
    if (form.phase === 'saving') return 'Saving…';
    if (busy) return `Uploading ${progress}%`;
    if (form.phase === 'failed') return 'Try again';
    if (adding) return files.length > 1 ? `Add ${files.length} parts` : 'Add part';
    return form.kind === 'series' ? 'Create series' : 'Add episode';
  };
  const cancel = () => {
    if (form.phase === 'uploading') {
      form.cancel();
      return;
    }
    form.reset();
    navigate(back);
  };

  return (
    <div className="pb-7">
      <BackLink to={back}>{adding ? series.title : 'Podcasts'}</BackLink>
      <PageHeader
        title={adding ? 'Add parts' : 'Upload'}
        subtitle={adding && `They go after part ${series.episodes.length} of ${series.title}`}
      />
      {!adding && (
        <>
          <UploadKind value="podcast" />
          <Section title="What is it?">
            <KindPicker />
          </Section>
          <Section title="Details">
            <UploadDetails />
          </Section>
        </>
      )}
      <Section
        title={isSeries ? 'Parts' : 'Audio'}
        description={
          isSeries
            ? 'Listeners get these in order. They can still open any part they like.'
            : undefined
        }
      >
        <UploadParts series={isSeries} before={adding ? series.episodes.length : 0} />
      </Section>
      {!adding && (
        <Section title="Who can listen" description="You can change this later.">
          <SwitchField
            label="Share with friends"
            description={form.share ? 'Shows up in Discover' : 'Only you can see it'}
            checked={form.share}
            disabled={busy}
            onChange={(share) => form.setDetails({ share })}
          />
        </Section>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-5.5 md:px-6">
        {form.error ? (
          <p
            role="alert"
            className="w-full text-danger @min-[41rem]/main:w-auto @min-[41rem]/main:flex-1"
          >
            {form.error}
          </p>
        ) : (
          <p
            aria-live="polite"
            className="w-full text-xs text-muted @min-[41rem]/main:w-auto @min-[41rem]/main:flex-1"
          >
            {hint()}
          </p>
        )}
        {form.phase !== 'saving' && (
          <Button variant="ghost" onClick={cancel}>
            {form.phase === 'uploading' ? 'Cancel upload' : 'Cancel'}
          </Button>
        )}
        <Button
          disabled={!user || !online || !canStart(form)}
          onClick={() => user && form.start({ uid: user.uid, name: ownerNameFor(user) })}
        >
          {label()}
        </Button>
      </div>
    </div>
  );
}
