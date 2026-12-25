import { LiveDot } from './LiveDot';

/** "Live" while the room is playing. */
export function LiveBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-accent">
      <LiveDot />
      Live
    </span>
  );
}
