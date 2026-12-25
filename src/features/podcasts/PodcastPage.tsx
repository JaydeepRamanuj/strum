import { Globe, Info, Lock, Pause, Play, Plus, Podcast as PodcastIcon } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { CollectionHeader } from '@/components/CollectionHeader';
import { ConfirmModal } from '@/components/ConfirmModal';
import { EmptyState } from '@/components/EmptyState';
import { textLinkClass } from '@/components/fieldStyles';
import { SectionHeading } from '@/components/SectionHeading';
import { Spinner } from '@/components/Spinner';
import { toast } from '@/components/toastStore';
import { usePlayerStore } from '@/features/player/playerStore';
import type { Episode } from '@/types/podcast';
import { EditEpisodeDialog } from './EditEpisodeDialog';
import { EditPodcastDialog } from './EditPodcastDialog';
import { EpisodeTime } from './EpisodeTime';
import { loadedEpisodeId, playEpisode } from './playPodcast';
import { PodcastCover } from './PodcastCover';
import { PodcastDownloadNote } from './PodcastDownloadNote';
import { PodcastMenu } from './PodcastMenu';
import { findPodcast, usePodcastStore } from './podcastStore';
import {
  finishedCount,
  formatMinutes,
  isFinished,
  isStarted,
  nextEpisode,
  resumeAt,
  skippedEpisode,
} from './progress';
import { SeriesParts } from './SeriesParts';
import { SeriesProgress } from './SeriesProgress';
import { SharePodcastDialog } from './SharePodcastDialog';
import { useUpdatePodcast } from './usePodcastActions';

type Dialog =
  | { kind: 'edit' | 'share' | 'delete' }
  | { kind: 'editEpisode' | 'deleteEpisode'; episode: Episode };

/** A series with its parts in order, or a single episode. */
export function PodcastPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const update = useUpdatePodcast();
  const podcast = usePodcastStore((s) => findPodcast(id, s));
  const loading = usePodcastStore((s) => s.own === null || s.shared === null);
  const progress = usePodcastStore((s) => s.progress?.[id ?? '']);
  const loaded = usePlayerStore(loadedEpisodeId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const ended = usePlayerStore(
    (s) => !s.isPlaying && s.durationSec > 0 && s.positionSec >= s.durationSec - 1,
  );
  const [reordering, setReordering] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  if (!podcast) {
    return (
      <>
        <BackLink to="/podcasts">Podcasts</BackLink>
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner label="Loading podcast" />
          </div>
        ) : (
          <EmptyState
            icon={<PodcastIcon />}
            title="This podcast isn't here any more"
            description="It was deleted, or its owner made it private."
            action={
              <Button variant="secondary" onClick={() => navigate('/podcasts')}>
                Back to podcasts
              </Button>
            }
          />
        )}
      </>
    );
  }

  const { episodes } = podcast;
  const mine = !podcast.owner;
  const series = podcast.kind === 'series';
  const parts = episodes.length;
  const current = episodes.find((e) => e.id === loaded);
  const started = isStarted(podcast, progress);
  const finished = isFinished(podcast, progress);
  // Once everything has been heard to the end, the button starts over.
  const active = finished && ended ? undefined : current;
  const next = active ?? nextEpisode(podcast, progress);
  const skipped = current && skippedEpisode(podcast, progress, current.id);
  const partOf = (e: Episode) => episodes.indexOf(e) + 1;
  const total = formatMinutes(episodes.reduce((sum, e) => sum + e.durationSec, 0));

  const playLabel = () => {
    if (current && isPlaying) return 'Pause';
    if (finished && !active) return 'Listen again';
    if (!series) return started ? 'Continue' : 'Play';
    return started || active ? `Continue part ${next ? partOf(next) : 1}` : 'Start with part 1';
  };

  const remove = async () => {
    const change = update(podcast, { deleted: true });
    // Straight away: the podcast is gone from this page before the server has answered.
    navigate('/podcasts');
    await change;
    toast.success(`Deleted “${podcast.title}”. You can restore it in Settings.`);
  };
  const removeEpisode = async (episode: Episode) => {
    await update(podcast, {
      episodes: episodes.filter((e) => e.id !== episode.id),
      deletedEpisodes: [
        ...podcast.deletedEpisodes,
        { ...episode, index: episodes.indexOf(episode) },
      ],
    });
    toast.success(`Deleted “${episode.title}”. You can restore it in Settings.`);
  };

  return (
    <div className="pb-7">
      <BackLink to="/podcasts">Podcasts</BackLink>
      <CollectionHeader
        image={<PodcastCover podcast={podcast} className="w-37 md:w-43" />}
        kind={series ? 'Series' : 'Single episode'}
        title={podcast.title}
        meta={[
          mine ? 'By you' : `By ${podcast.owner?.name}`,
          series && `${parts} ${parts === 1 ? 'part' : 'parts'}`,
          total,
        ]
          .filter(Boolean)
          .join(', ')}
        actions={
          <>
            {next && (
              <Button onClick={() => playEpisode(podcast, next.id, { quiet: true })}>
                {current && isPlaying ? (
                  <Pause className="fill-current" aria-hidden />
                ) : (
                  <Play className="fill-current" aria-hidden />
                )}
                {playLabel()}
              </Button>
            )}
            {mine && !podcast.isPublic && (
              <Button variant="secondary" onClick={() => setDialog({ kind: 'share' })}>
                <Globe aria-hidden />
                Share with friends
              </Button>
            )}
            {mine && series && (
              <Button
                variant="secondary"
                onClick={() => navigate(`/podcasts/upload?to=${podcast.id}`)}
              >
                <Plus aria-hidden />
                Add parts
              </Button>
            )}
            <PodcastMenu
              podcast={podcast}
              progress={progress}
              onEdit={() => setDialog({ kind: 'edit' })}
              onReorder={() => setReordering(true)}
              onShare={() => setDialog({ kind: 'share' })}
              onDelete={() => setDialog({ kind: 'delete' })}
            />
          </>
        }
      >
        {mine && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs">
            {podcast.isPublic ? (
              <Globe className="size-3.5 shrink-0" aria-hidden />
            ) : (
              <Lock className="size-3.5 shrink-0" aria-hidden />
            )}
            {podcast.isPublic ? 'Friends can find it in Discover' : 'Only you can see it'}
          </p>
        )}
        <PodcastDownloadNote podcast={podcast} />
        {series && podcast.description && (
          <p className="mt-2 max-w-[60ch] whitespace-pre-line text-fg">{podcast.description}</p>
        )}
        {(started || current) && (
          <div className="mt-3.5">
            <SeriesProgress podcast={podcast} progress={progress} className="h-1.5 max-w-105" />
            <p className="mt-1.5 text-xs tabular-nums">
              {finished
                ? series
                  ? 'You finished this series'
                  : 'Finished'
                : series
                  ? `${finishedCount(podcast, progress)} of ${parts} finished`
                  : next && <EpisodeTime episode={next} progress={progress} />}
            </p>
          </div>
        )}
      </CollectionHeader>

      {current && skipped && (
        <div
          role="status"
          className="mx-4 mb-1.5 flex items-center gap-3 rounded-[10px] border border-border p-3 md:mx-6"
        >
          <Info className="size-4.5 shrink-0 text-accent" aria-hidden />
          <p className="min-w-0 flex-1">
            <span className="block font-medium">You skipped ahead to part {partOf(current)}</span>
            <span className="block text-xs text-muted">
              Part {partOf(skipped)} comes first in this series.
            </span>
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => playEpisode(podcast, skipped.id, { quiet: true })}
          >
            {resumeAt(skipped, progress) > 0 ? 'Continue' : 'Play'} part {partOf(skipped)}
          </Button>
        </div>
      )}

      {series ? (
        <section aria-labelledby="parts-heading">
          <SectionHeading
            id="parts-heading"
            action={
              reordering && (
                <button
                  type="button"
                  className={textLinkClass}
                  onClick={() => setReordering(false)}
                >
                  Done
                </button>
              )
            }
          >
            {reordering ? 'Drag parts into order' : 'Parts, in order'}
          </SectionHeading>
          <SeriesParts
            podcast={podcast}
            progress={progress}
            reordering={reordering && mine}
            onEdit={mine ? (episode) => setDialog({ kind: 'editEpisode', episode }) : undefined}
            onDelete={mine ? (episode) => setDialog({ kind: 'deleteEpisode', episode }) : undefined}
          />
        </section>
      ) : (
        podcast.description && (
          <section aria-labelledby="about-heading">
            <SectionHeading id="about-heading">About this episode</SectionHeading>
            <p className="max-w-[64ch] px-4 whitespace-pre-line md:px-6">{podcast.description}</p>
          </section>
        )
      )}

      {dialog?.kind === 'edit' && <EditPodcastDialog podcast={podcast} onClose={close} />}
      {dialog?.kind === 'share' && <SharePodcastDialog podcast={podcast} onClose={close} />}
      {dialog?.kind === 'editEpisode' && (
        <EditEpisodeDialog podcast={podcast} episode={dialog.episode} onClose={close} />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmModal
          open
          onClose={close}
          title={`Delete “${podcast.title}”?`}
          description={`${podcast.isPublic ? 'It disappears for your friends too. ' : ''}You can restore it in Settings.`}
          confirmLabel={series ? 'Delete series' : 'Delete episode'}
          onConfirm={remove}
        />
      )}
      {dialog?.kind === 'deleteEpisode' && (
        <ConfirmModal
          open
          onClose={close}
          title={`Delete “${dialog.episode.title}”?`}
          description="The parts after it move up a number. You can restore it in Settings."
          confirmLabel="Delete part"
          onConfirm={() => removeEpisode(dialog.episode)}
        />
      )}
    </div>
  );
}
