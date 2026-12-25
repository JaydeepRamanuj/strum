import { Plus, Radio } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { SectionHeading } from '@/components/SectionHeading';
import { Spinner } from '@/components/Spinner';
import type { Room } from '@/types/room';
import { createRoom } from './roomApi';
import { RoomCard } from './RoomCard';
import { RoomDetailsDialog } from './RoomDetailsDialog';
import { isLive } from './roomTimeline';
import { useMe } from './useMe';
import { useRooms, useServerNow } from './useRoomData';

/** Everyone's rooms: live ones first, then the closed ones with when they are usually on. */
export function RoomsPage() {
  const me = useMe();
  const navigate = useNavigate();
  const nowMs = useServerNow();
  const { data, loading, error } = useRooms(me?.uid ?? null);
  const [creating, setCreating] = useState(false);

  // The user's own room comes first in its group.
  const own = (room: Room) => Number(room.ownerUid === me?.uid);
  const rooms = [...(data ?? [])].sort((a, b) => own(b) - own(a) || a.name.localeCompare(b.name));
  const live = rooms.filter((r) => isLive(r, nowMs));
  const closed = rooms.filter((r) => !isLive(r, nowMs));
  const hasRoom = rooms.some((r) => r.ownerUid === me?.uid);

  const createButton = (
    <Button onClick={() => setCreating(true)}>
      <Plus aria-hidden />
      Create your room
    </Button>
  );

  const section = (title: string, list: Room[]) =>
    list.length > 0 && (
      <section aria-label={title}>
        <SectionHeading>{title}</SectionHeading>
        <ul className="border-t border-border">
          {list.map((room) => (
            <li key={room.id}>
              <RoomCard room={room} nowMs={nowMs} mine={room.ownerUid === me?.uid} />
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <>
      <PageHeader
        title="Rooms"
        subtitle="Listen to the same song at the same time"
        actions={data && rooms.length > 0 && !hasRoom && createButton}
      />

      {loading && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading rooms" />
        </div>
      )}
      {!loading && error && !data && (
        <EmptyState
          icon={<Radio />}
          title="Couldn't load rooms"
          description="Check your connection and try again."
        />
      )}
      {data && rooms.length === 0 && (
        <EmptyState
          icon={<Radio />}
          title="No rooms yet"
          description="Create a room, queue some songs, and friends can listen along and request more."
          action={createButton}
        />
      )}
      {data && rooms.length > 0 && (
        <div className="pb-7">
          {section('Live now', live)}
          {section('Closed', closed)}
        </div>
      )}

      {creating && me && (
        <RoomDetailsDialog
          title="Create your room"
          submitLabel="Create"
          onClose={() => setCreating(false)}
          onSubmit={async (details) => {
            await createRoom(me, details);
            navigate(`/rooms/${me.uid}`);
          }}
        />
      )}
    </>
  );
}
