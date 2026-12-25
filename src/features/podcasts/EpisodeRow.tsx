import { useSortable } from '@dnd-kit/sortable';
import clsx from 'clsx';
import {
  AudioLines,
  Check,
  EllipsisVertical,
  GripVertical,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { IconButton } from '@/components/IconButton';
import { Menu, type MenuItem } from '@/components/Menu';
import { MenuHeader } from '@/components/MenuHeader';
import { DownloadMark } from '@/features/offline/DownloadMark';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { useDownloadItem } from '@/features/offline/useDownloadItem';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import type { Episode, Podcast, PodcastProgress } from '@/types/podcast';
import { EpisodeProgressBar } from './EpisodeProgressBar';
import { episodeSongs } from './episodeSongs';
import { EpisodeTime } from './EpisodeTime';
import { playEpisode, playFromStart, setEpisodeDone } from './playPodcast';
import { PodcastCover } from './PodcastCover';
import { formatMinutes, isDone, resumeAt } from './progress';

interface EpisodeRowProps {
  podcast: Podcast;
  episode: Episode;
  /** 1 for the first. */
  part: number;
  progress: PodcastProgress | undefined;
  /** This part is loaded in the player. */
  isCurrent: boolean;
  isPlaying: boolean;
  /** The part "Continue" would play. */
  isNext: boolean;
  /** The owner is dragging parts into order. */
  reordering: boolean;
  /** Owner only. */
  onEdit?: () => void;
  onDelete?: () => void;
}

/** One part on the trail that leads through a series. */
export function EpisodeRow({
  podcast,
  episode,
  part,
  progress,
  isCurrent,
  isPlaying,
  isNext,
  reordering,
  onEdit,
  onDelete,
}: EpisodeRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: episode.id,
    disabled: !reordering,
  });
  const done = isDone(progress, episode.id);
  const partWay = !done && resumeAt(episode, progress) > 0;
  const playing = isCurrent && isPlaying;
  const online = useOnlineStatus();
  const downloaded = useDownloadsStore((s) => Boolean(s.entries[episode.id]));
  const downloadItem = useDownloadItem(episode.id, () =>
    episodeSongs(podcast).find((s) => s.id === episode.id)!,
  );

  const items: MenuItem[] = [
    {
      label: 'Play from the start',
      icon: <Play />,
      onSelect: () => playFromStart(podcast, episode.id),
    },
    {
      label: done ? 'Mark as not finished' : 'Mark as finished',
      icon: done ? <RotateCcw /> : <Check />,
      onSelect: () => setEpisodeDone(podcast.id, episode.id, !done),
    },
    downloadItem,
    ...(onEdit
      ? [{ label: 'Edit part', icon: <Pencil />, separated: true, onSelect: onEdit }]
      : []),
    ...(onDelete
      ? [{ label: 'Delete part', icon: <Trash2 />, danger: true, onSelect: onDelete }]
      : []),
  ];

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
      }}
      aria-current={isCurrent || undefined}
      className={clsx(
        'relative flex items-start pr-1.5 md:pr-4',
        // The trail: from the first marker to the last.
        'before:absolute before:inset-y-0 before:left-[30px] before:w-0.5 first:before:top-7 last:before:bottom-[calc(100%-1.75rem)] only:before:hidden md:before:left-[38px]',
        done ? 'before:bg-accent-soft' : 'before:bg-border',
        isDragging ? 'z-10 bg-surface shadow-pop' : isCurrent ? 'bg-tint' : 'hover:bg-hover',
        !online && !downloaded && 'opacity-45',
      )}
    >
      <button
        type="button"
        disabled={reordering}
        onClick={() => playEpisode(podcast, episode.id, { quiet: true })}
        aria-label={`${playing ? 'Pause' : 'Play'} part ${part}, ${episode.title}${done ? ', finished' : ''}`}
        className="grid min-w-0 flex-1 grid-cols-[1.875rem_minmax(0,1fr)_auto] items-start gap-3.5 py-3 pl-4 text-left -outline-offset-2 md:pl-6"
      >
        <span
          className={clsx(
            'relative grid size-7.5 place-items-center rounded-lg border text-xs font-medium tabular-nums',
            isCurrent
              ? 'border-accent bg-accent text-accent-fg'
              : done
                ? 'border-accent-soft bg-tint text-accent'
                : clsx('bg-surface', isNext ? 'border-accent text-fg' : 'border-border text-muted'),
          )}
        >
          {reordering ? (
            part
          ) : playing ? (
            <AudioLines className="size-4" aria-hidden />
          ) : isCurrent ? (
            <Play className="size-3.5 fill-current" aria-hidden />
          ) : done ? (
            <Check className="size-4" aria-hidden />
          ) : (
            part
          )}
        </span>
        <span className="min-w-0 pt-1.5">
          <span
            className={clsx('block font-medium break-words', done && !isCurrent && 'text-muted')}
          >
            {episode.title}{' '}
            <span className="inline-flex align-[-2px]">
              <DownloadMark songId={episode.id} />
            </span>
          </span>
          {episode.description && (
            <span className="mt-0.5 line-clamp-2 max-w-[64ch] text-xs text-muted">
              {episode.description}
            </span>
          )}
          {(partWay || isCurrent) && (
            <span className="mt-1.5 flex items-center gap-2.5">
              <EpisodeProgressBar episode={episode} progress={progress} className="h-1 w-32" />
              <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                <EpisodeTime episode={episode} progress={progress} />
              </span>
            </span>
          )}
        </span>
        <span className="pt-1.5 text-xs whitespace-nowrap text-muted tabular-nums">
          {formatMinutes(episode.durationSec)}
        </span>
      </button>
      {reordering ? (
        <button
          type="button"
          aria-label={`Drag ${episode.title} to reorder`}
          className="mt-2 grid size-9.5 cursor-grab touch-none place-items-center rounded-md text-muted hover:text-fg"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
      ) : (
        <Menu
          className="mt-2 inline-flex"
          items={items}
          header={
            <MenuHeader
              image={<PodcastCover podcast={podcast} small className="w-9.5" />}
              title={episode.title}
              subtitle={`Part ${part} of ${podcast.episodes.length}`}
            />
          }
          trigger={({ open, toggle }) => (
            <IconButton
              label={`More options for ${episode.title}`}
              aria-haspopup="menu"
              aria-expanded={open}
              icon={<EllipsisVertical className="size-4" />}
              onClick={toggle}
            />
          )}
        />
      )}
    </li>
  );
}
