import { ChevronRight, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Cover } from '@/components/Cover';
import type { Room } from '@/types/room';
import { LiveBadge } from './LiveBadge';
import { roomPosition } from './roomTimeline';
import { useListenerCount } from './useListenerCount';

interface RoomCardProps {
  room: Room;
  nowMs: number;
  mine: boolean;
}

/** One room in the list: what is playing if it is live, otherwise when it usually is. */
export function RoomCard({ room, nowMs, mine }: RoomCardProps) {
  const at = roomPosition(room, nowMs);
  const song = at ? room.songs[at.index] : null;
  const live = song !== null;
  const when = room.activeTimes ? `Usually ${room.activeTimes}` : 'Closed right now';
  const listening = useListenerCount(room.id, live);

  return (
    <Link
      to={`/rooms/${room.id}`}
      className="flex min-h-14 items-center gap-3 border-b border-border px-4 py-2 hover:bg-hover md:gap-3.5 md:px-6"
    >
      {song ? (
        <Cover src={song.coverUrl} seed={song.id} className="size-9.5" />
      ) : (
        <span className="grid size-9.5 shrink-0 place-items-center rounded-lg border border-border bg-surface text-muted">
          <Radio className="size-4.5" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{room.name}</span>
        <span className="block truncate text-xs text-muted">
          {[mine ? 'Your room' : `By ${room.ownerName}`, room.genre].filter(Boolean).join(', ')}
        </span>
        {/* Wide pages have a column for this. */}
        <span className="block truncate text-xs text-muted @min-[41rem]/main:hidden">
          {song ? `Playing ${song.title}` : when}
        </span>
      </span>
      <span className="hidden min-w-0 flex-1 @min-[41rem]/main:block">
        {song && <span className="block truncate font-medium">{song.title}</span>}
        <span className="block truncate text-xs text-muted">
          {song ? (listening ? `${listening} listening` : song.artist) : when}
        </span>
      </span>
      {live ? <LiveBadge /> : <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />}
    </Link>
  );
}
