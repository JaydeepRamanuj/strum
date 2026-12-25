import clsx from 'clsx';
import { isBusy, usePodcastUpload } from '@/features/podcasts/podcastUpload';
import { useUploadStore, activeUploadCount } from './uploadStore';

/** Shows how many uploads are still running, on the Upload nav item. */
export function UploadBadge({ className }: { className?: string }) {
  const songs = useUploadStore((s) => activeUploadCount(s.items));
  const parts = usePodcastUpload((s) =>
    isBusy(s) ? s.files.filter((f) => f.status !== 'uploaded').length : 0,
  );
  const count = songs + parts;
  if (count === 0) return null;
  return (
    <span
      aria-label={`${count} uploads in progress`}
      className={clsx(
        'rounded-md bg-accent px-1.5 text-2xs font-semibold text-accent-fg tabular-nums',
        className,
      )}
    >
      {count}
    </span>
  );
}
