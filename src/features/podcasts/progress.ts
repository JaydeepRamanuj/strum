import { formatTotalDuration } from '@/lib/formatters';
import type { Episode, EpisodeProgress, Podcast, PodcastProgress } from '@/types/podcast';

/** An episode counts as finished this close to its end. */
export const FINISHED_WITHIN_SEC = 15;

type Progress = PodcastProgress | undefined;

const entry = (progress: Progress, id: string): EpisodeProgress | undefined =>
  progress?.episodes[id];

export const isDone = (progress: Progress, id: string): boolean =>
  entry(progress, id)?.done === true;

/** Where to start an episode: where it was left, or its start if that was at the end. */
export function resumeAt(episode: Pick<Episode, 'id' | 'durationSec'>, progress: Progress): number {
  const at = entry(progress, episode.id)?.positionSec ?? 0;
  return at > 0 && at < episode.durationSec - FINISHED_WITHIN_SEC ? at : 0;
}

export const finishedCount = (podcast: Podcast, progress: Progress): number =>
  podcast.episodes.filter((e) => isDone(progress, e.id)).length;

export const isFinished = (podcast: Podcast, progress: Progress): boolean =>
  podcast.episodes.length > 0 && finishedCount(podcast, progress) === podcast.episodes.length;

export const isStarted = (podcast: Podcast, progress: Progress): boolean =>
  podcast.episodes.some((e) => isDone(progress, e.id) || resumeAt(e, progress) > 0);

/**
 * What "Continue" plays: the last part if it isn't finished, else the next unfinished one after it,
 * else any unfinished one, else the first.
 */
export function nextEpisode(podcast: Podcast, progress: Progress): Episode | null {
  const { episodes } = podcast;
  const last = episodes.findIndex((e) => e.id === progress?.lastEpisodeId);
  const open = (e: Episode) => !isDone(progress, e.id);
  return episodes.slice(Math.max(0, last)).find(open) ?? episodes.find(open) ?? episodes[0] ?? null;
}

/** The part of a series that should come before `episodeId`, if the listener skipped one. */
export function skippedEpisode(
  podcast: Podcast,
  progress: Progress,
  episodeId: string,
): Episode | null {
  if (podcast.kind !== 'series' || isDone(progress, episodeId)) return null;
  const at = podcast.episodes.findIndex((e) => e.id === episodeId);
  return podcast.episodes.slice(0, Math.max(0, at)).find((e) => !isDone(progress, e.id)) ?? null;
}

/** How much of an episode has been heard, 0–1. */
export function heardFraction(episode: Episode, progress: Progress): number {
  if (isDone(progress, episode.id)) return 1;
  if (!(episode.durationSec > 0)) return 0;
  return Math.min(1, resumeAt(episode, progress) / episode.durationSec);
}

/** "31 min", "1 hr 5 min"; never "0 min". */
export const formatMinutes = (seconds: number): string =>
  formatTotalDuration(Math.max(60, seconds));

/** "6 parts" for a series, "31 min" for a single episode. */
export function podcastSize({ kind, episodes }: Podcast): string {
  if (kind === 'single') return formatMinutes(episodes[0]?.durationSec ?? 0);
  return `${episodes.length} ${episodes.length === 1 ? 'part' : 'parts'}`;
}

/** "31 min", or "12 min left" for an episode that was left part-way. */
export function timeLabel(
  episode: Pick<Episode, 'id' | 'durationSec'>,
  progress: Progress,
): string {
  const at = isDone(progress, episode.id) ? 0 : resumeAt(episode, progress);
  return at > 0
    ? `${formatMinutes(episode.durationSec - at)} left`
    : formatMinutes(episode.durationSec);
}
