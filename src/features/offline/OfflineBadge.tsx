import clsx from 'clsx';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';

/** "Offline" next to the logo while there is no connection. */
export function OfflineBadge({ className }: { className?: string }) {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <span
      role="status"
      className={clsx(
        'inline-flex items-center gap-1.5 text-2xs font-normal text-muted',
        className,
      )}
    >
      <WifiOff className="size-3" aria-hidden />
      Offline
    </span>
  );
}
