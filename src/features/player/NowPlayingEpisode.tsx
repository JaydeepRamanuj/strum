import { textLinkClass } from '@/components/fieldStyles';
import { EpisodeTime } from '@/features/podcasts/EpisodeTime';
import { setEpisodeDone } from '@/features/podcasts/playPodcast';
import { findPodcast, usePodcastStore } from '@/features/podcasts/podcastStore';
import { isDone } from '@/features/podcasts/progress';
import { formatDuration } from '@/lib/formatters';
import type { Song } from '@/types/song';
import { usePlayerStore } from './playerStore';

/** Below the controls while an episode plays: what comes next, and marking it as finished. */
export function NowPlayingEpisode({ song }: { song: Song }) {
  const next = usePlayerStore((s) => s.queue[s.index + 1] ?? null);
  const podcast = usePodcastStore((s) => findPodcast(song.podcast?.id, s));
  const progress = usePodcastStore((s) => s.progress?.[song.podcast?.id ?? '']);
  if (!song.podcast) return null;

  const nextEpisode = podcast?.episodes.find((e) => e.id === next?.id);
  const done = isDone(progress, song.id);
  const podcastId = song.podcast.id;

  return (
    <div>
      {next && (
        <button
          type="button"
          onClick={() => usePlayerStore.getState().next()}
          className="group flex w-full items-center gap-3 border-y border-border py-3 text-left"
        >
          {next.podcast && (
            <span className="grid size-7.5 shrink-0 place-items-center rounded-lg border border-border text-xs font-medium text-muted tabular-nums">
              {next.podcast.part}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted">Up next</span>
            <span className="block truncate font-medium underline-offset-3 group-hover:underline">
              {next.title}
            </span>
          </span>
          <span className="text-xs text-muted tabular-nums">
            {nextEpisode ? (
              <EpisodeTime episode={nextEpisode} progress={progress} />
            ) : (
              formatDuration(next.durationSec)
            )}
          </span>
        </button>
      )}
      <div className="flex items-baseline justify-between gap-3 pt-2.5 text-muted">
        <span>
          {!next &&
            (song.podcast.kind === 'series'
              ? 'This is the last part.'
              : 'Playback stops after this episode.')}
        </span>
        <button
          type="button"
          className={`${textLinkClass} shrink-0`}
          onClick={() => setEpisodeDone(podcastId, song.id, !done)}
        >
          {done ? 'Mark as not finished' : 'Mark as finished'}
        </button>
      </div>
    </div>
  );
}
