import { SidebarHeading } from '@/components/layout/SidebarHeading';
import { SidebarLink } from '@/components/layout/SidebarLink';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import type { Room } from '@/types/room';
import { LiveDot } from './LiveDot';
import { useListenerCount } from './useListenerCount';
import { useLiveRooms } from './useLiveRooms';

function LiveRow({ room }: { room: Room }) {
  const count = useListenerCount(room.id, true);
  return (
    <SidebarLink
      to={`/rooms/${room.id}`}
      lead={
        <span className="pr-2.5 pl-2.5">
          <LiveDot />
        </span>
      }
      count={count || null}
    >
      {room.name}
    </SidebarLink>
  );
}

/** Rooms that are live, in the desktop sidebar. Hidden when there are none. */
export function SidebarLive() {
  const rooms = useLiveRooms();
  const online = useOnlineStatus();
  if (!online || rooms.length === 0) return null;
  return (
    <section aria-labelledby="sidebar-live">
      <SidebarHeading id="sidebar-live">Live now</SidebarHeading>
      <ul>
        {rooms.map(({ room }) => (
          <li key={room.id}>
            <LiveRow room={room} />
          </li>
        ))}
      </ul>
    </section>
  );
}
