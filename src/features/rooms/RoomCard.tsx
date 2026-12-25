import { ChevronRight, Radio } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cover } from '@/components/Cover';
import type { Room } from '@/types/room';
import { LiveBadge } from './LiveBadge';
import { countListeners } from './roomApi';
import { LISTENER_GONE_MS } from './roomSongs';
import { roomPosition } from './roomTimeline';
import { serverNow } from './serverClock';

const COUNT_EVERY_MS = 60_000;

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
  const [listening, setListening] = useState<number | null>(null);

  useEffect(() => {
    if (!live) return;
    const count = () =>
      countListeners(room.id, serverNow() - LISTENER_GONE_MS)
        .then(setListening)
        .catch(() => undefined);
    void count();
    const timer = setInterval(() => void count(), COUNT_EVERY_MS);
    return () => clearInterval(timer);
  }, [live, room.id]);

  const about = [
    mine ? 'Your room' : `By ${room.ownerName}`,
    room.genre,
    live && listening ? `${listening} listening` : '',
  ];

  return (
    <Link
      to={`/rooms/${room.id}`}
      className="flex items-center gap-3 rounded-xl bg-surface-2 p-3 transition-colors hover:bg-zinc-700"
    >
      {song ? (
        <Cover src={song.coverUrl} seed={song.id} className="size-14" rounded="md" />
      ) : (
        <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface text-muted">
          <Radio className="size-6" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium">{room.name}</span>
          {live && <LiveBadge />}
        </span>
        <span className="block truncate text-xs text-muted">
          {about.filter(Boolean).join(' · ')}
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted">
          {song
            ? `Playing ${song.title} · ${song.artist}`
            : room.activeTimes
              ? `Usually ${room.activeTimes}`
              : 'Closed right now'}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
    </Link>
  );
}
