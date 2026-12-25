import { useSortable } from '@dnd-kit/sortable';
import clsx from 'clsx';
import { CircleAlert, CircleCheck, GripVertical, X } from 'lucide-react';
import { inputClass } from '@/components/fieldStyles';
import { IconButton } from '@/components/IconButton';
import { ProgressBar } from '@/components/ProgressBar';
import { formatBytes } from '@/lib/formatters';
import { MAX_EPISODE_DESCRIPTION, MAX_EPISODE_TITLE } from './podcastData';
import { usePodcastUpload, type PartFile } from './podcastUpload';
import { formatMinutes } from './progress';

interface UploadPartRowProps {
  item: PartFile;
  /** Its number in the series; null for a single episode, which needs no title of its own. */
  part: number | null;
  /** Uploading or saving: nothing can be changed. */
  busy: boolean;
  sortable: boolean;
  maxMb: number;
}

const fieldClass = `${inputClass} h-9! px-2.5!`;

/** One audio file in the upload form. */
export function UploadPartRow({ item, part, busy, sortable, maxMb }: UploadPartRowProps) {
  const { updateFile, removeFile } = usePodcastUpload.getState();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.key,
    disabled: !sortable,
  });
  const facts = [
    item.file.name,
    item.reading ? 'reading…' : item.durationSec > 0 && formatMinutes(item.durationSec),
    formatBytes(item.file.size),
  ];

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
      }}
      className={clsx(
        'relative flex items-start gap-3 border-b border-border py-3',
        isDragging && 'z-10 bg-surface shadow-pop',
      )}
    >
      {part !== null && (
        <span className="mt-0.5 grid size-7.5 shrink-0 place-items-center rounded-lg border border-border bg-surface text-xs font-medium text-muted tabular-nums">
          {part}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {part !== null && (
          <div className="mb-1.5 grid gap-1.5">
            <input
              aria-label={`Title of part ${part}`}
              placeholder="Part title"
              className={fieldClass}
              value={item.title}
              maxLength={MAX_EPISODE_TITLE}
              disabled={busy}
              onChange={(e) => updateFile(item.key, { title: e.target.value })}
            />
            <input
              aria-label={`Description of part ${part}`}
              placeholder="What this part covers (optional)"
              className={fieldClass}
              value={item.description}
              maxLength={MAX_EPISODE_DESCRIPTION}
              disabled={busy}
              onChange={(e) => updateFile(item.key, { description: e.target.value })}
            />
          </div>
        )}
        <p className="text-xs break-words text-muted">{facts.filter(Boolean).join(', ')}</p>
        {item.tooBig && (
          <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs text-danger">
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            Too big: the limit is {maxMb} MB. Export it as an MP3, or split it, and add it again.
          </p>
        )}
        {item.status === 'uploading' && (
          <ProgressBar label={`Uploading ${item.file.name}`} value={item.progress} />
        )}
        {item.status === 'uploaded' && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-accent">
            <CircleCheck className="size-4" aria-hidden /> Uploaded
          </p>
        )}
        {item.status === 'error' && (
          <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs text-danger">
            <CircleAlert className="size-4 shrink-0" aria-hidden /> {item.error}
          </p>
        )}
      </div>
      {!busy && (
        <div className="-mr-2 flex items-center">
          <IconButton
            label={`Remove ${item.file.name}`}
            size="sm"
            icon={<X className="size-4" />}
            onClick={() => removeFile(item.key)}
          />
          {sortable && (
            <button
              type="button"
              aria-label={`Drag ${item.title || item.file.name} to reorder`}
              className="grid h-9 w-7 cursor-grab touch-none place-items-center rounded-md text-muted hover:text-fg"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="size-4" aria-hidden />
            </button>
          )}
        </div>
      )}
    </li>
  );
}
