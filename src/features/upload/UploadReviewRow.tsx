import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { Cover } from '@/components/Cover';
import { inputClass, textLinkClass } from '@/components/fieldStyles';
import { IconButton } from '@/components/IconButton';
import { ProgressBar } from '@/components/ProgressBar';
import { formatBytes, formatDuration } from '@/lib/formatters';
import type { Song } from '@/types/song';
import { findDuplicate } from './duplicates';
import type { UploadEdit, UploadItem } from './uploadStore';

interface UploadReviewRowProps {
  item: UploadItem;
  library: Song[];
  onEdit: (id: string, edit: UploadEdit) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}

const fieldClass = `${inputClass} h-9! px-2.5!`;

export function UploadReviewRow({
  item,
  library,
  onEdit,
  onRemove,
  onRetry,
}: UploadReviewRowProps) {
  const editable = item.status === 'pending' && !item.reading;
  const duplicate = editable
    ? findDuplicate(
        { title: item.title, artist: item.artist, durationSec: item.durationSec },
        library,
      )
    : undefined;

  return (
    <li className="flex items-start gap-3 border-b border-border py-3.5 pr-2.5 pl-4 md:pr-4.5 md:pl-6">
      <Cover src={item.coverPreviewUrl} seed={item.id} className="size-11.5" />

      <div className="min-w-0 flex-1">
        <div className="mb-2 grid gap-2 @min-[41rem]/main:grid-cols-[1.2fr_1fr_1fr]">
          <input
            aria-label="Title"
            className={fieldClass}
            value={item.title}
            disabled={!editable}
            onChange={(e) => onEdit(item.id, { title: e.target.value })}
          />
          <input
            aria-label="Artist"
            className={fieldClass}
            value={item.artist}
            disabled={!editable}
            onChange={(e) => onEdit(item.id, { artist: e.target.value })}
          />
          <input
            aria-label="Album"
            className={fieldClass}
            value={item.album}
            placeholder="Album"
            disabled={!editable}
            onChange={(e) => onEdit(item.id, { album: e.target.value })}
          />
        </div>

        <p className="truncate text-xs text-muted">
          {item.file.name}, {formatDuration(item.durationSec)}, {formatBytes(item.file.size)}
        </p>

        {duplicate && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs">
            <Info className="size-4 shrink-0 text-accent" aria-hidden />
            Looks like a duplicate of “{duplicate.title}”. Remove this row to skip it.
          </p>
        )}

        <StatusLine item={item} onRetry={onRetry} />
      </div>

      {editable || item.status === 'error' ? (
        <IconButton
          label={`Remove ${item.file.name}`}
          icon={<X className="size-4" />}
          size="sm"
          onClick={() => onRemove(item.id)}
        />
      ) : null}
    </li>
  );
}

function StatusLine({ item, onRetry }: { item: UploadItem; onRetry: (id: string) => void }) {
  if (item.reading) return <p className="text-xs text-muted">Reading tags…</p>;
  switch (item.status) {
    case 'pending':
      return <p className="text-xs text-muted">Ready to upload</p>;
    case 'uploading':
      return (
        <div>
          <ProgressBar label={`Uploading ${item.file.name}`} value={item.progress} />
          <p className="text-xs text-muted">Uploading {item.progress}%</p>
        </div>
      );
    case 'saving':
      return <p className="text-xs text-muted">Saving to your library…</p>;
    case 'done':
      return (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-accent">
          <CircleCheck className="size-4" aria-hidden /> Added to your library
        </p>
      );
    case 'error':
      return (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
          <p role="alert" className="flex items-center gap-1.5 text-danger">
            <CircleAlert className="size-4" aria-hidden /> {item.error}
          </p>
          <button type="button" onClick={() => onRetry(item.id)} className={textLinkClass}>
            Retry
          </button>
        </div>
      );
  }
}
