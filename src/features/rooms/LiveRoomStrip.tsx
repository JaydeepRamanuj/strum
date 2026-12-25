import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { buttonClass } from '@/components/buttonStyles';
import { LiveDot } from './LiveDot';
import { joinRoom, useRoomSession } from './roomSession';
import { useListenerCount } from './useListenerCount';
import type { LiveRoom } from './useLiveRooms';
import { useMe } from './useMe';

/** A live room at the top of Home, to join with one tap. */
export function LiveRoomStrip({ room, song }: LiveRoom) {
  const me = useMe();
  const navigate = useNavigate();
  const joined = useRoomSession((s) => s.roomId === room.id);
  const count = useListenerCount(room.id, true);
  const mine = room.ownerUid === me?.uid;
  const to = `/rooms/${room.id}`;

  return (
    <div className="flex items-center gap-3 border-t border-border bg-tint px-4 py-2.5 last:border-b md:px-6">
      <LiveDot />
      <div className="min-w-0 flex-1">
        <Link to={to} className="block truncate font-medium hover:underline">
          {room.name}
        </Link>
        <p className="truncate text-xs text-muted">
          {mine ? 'Your room' : room.ownerName}
          {count ? `, ${count} listening to ` : ', playing '}
          {song.title}
        </p>
      </div>
      {joined || !me ? (
        <Link to={to} className={buttonClass('secondary', 'sm')}>
          Open
        </Link>
      ) : (
        <Button
          size="sm"
          onClick={() => {
            joinRoom(room, me);
            navigate(to);
          }}
        >
          {mine ? 'Listen' : 'Join'}
        </Button>
      )}
    </div>
  );
}
