import { WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { textLinkClass } from '@/components/fieldStyles';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { useOnlineStatus } from './useOnlineStatus';

/** A slim bar shown while there is no connection, pointing to songs that still play. */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const downloads = useDownloadsStore((s) => Object.keys(s.entries).length);
  if (online) return null;
  return (
    <div
      role="status"
      className="flex shrink-0 items-center gap-2 border-b border-border bg-surface px-4 py-2 text-xs md:px-6"
    >
      <WifiOff className="size-3.5 shrink-0" aria-hidden />
      {downloads > 0 ? (
        <span>
          You're offline. Only downloaded songs can play.{' '}
          <Link to="/library?view=downloads" className={textLinkClass}>
            Play downloads
          </Link>
        </span>
      ) : (
        <span>
          You're offline. Your library is still here, but songs can't play and uploads are paused.
        </span>
      )}
    </div>
  );
}
