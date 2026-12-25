import clsx from 'clsx';
import { useSortable } from '@dnd-kit/sortable';
import { GripVertical, X } from 'lucide-react';
import { IconButton } from '@/components/IconButton';
import { formatDuration, formatTotalDuration } from '@/lib/formatters';
import type { Song } from '@/types/song';
import { SongCover } from './SongCover';

interface QueueRowProps {
  id: string;
  song: Song;
  /** Shown after the artist, e.g. who requested it in a room. */
  note?: string;
  /** The row can only be looked at: no reordering or removing (a room someone else runs). */
  readOnly?: boolean;
  onRemove?: () => void;
}

/** One "Next up" row. Drag the grip to reorder. */
export function QueueRow({ id, song, note, readOnly = false, onRemove }: QueueRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: readOnly,
  });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
      }}
      className={clsx(
        'relative flex items-center gap-2.5 rounded-[7px] py-1.5 pr-1 hover:bg-hover',
        readOnly ? 'pl-2' : 'pl-0.5',
        isDragging && 'z-10 bg-surface shadow-pop',
      )}
    >
      {song.podcast && (
        <span aria-hidden className="w-5 shrink-0 text-center text-xs text-muted tabular-nums">
          {song.podcast.part}
        </span>
      )}
      {!readOnly && (
        <button
          type="button"
          aria-label={`Reorder ${song.title}`}
          className="-mr-2 grid h-9 w-6.5 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted hover:text-fg"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
      )}
      <SongCover song={song} className="size-8.5" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{song.title}</p>
        <p className="truncate text-xs text-muted">
          {song.podcast
            ? formatTotalDuration(Math.max(60, song.durationSec))
            : [song.artist, note].filter(Boolean).join(' · ')}
        </p>
      </div>
      {song.podcast ? null : readOnly ? (
        <span className="pr-1.5 text-xs text-muted tabular-nums">
          {formatDuration(song.durationSec)}
        </span>
      ) : (
        <IconButton
          label={`Remove ${song.title} from queue`}
          icon={<X className="size-4" />}
          size="sm"
          onClick={onRemove}
        />
      )}
    </li>
  );
}
