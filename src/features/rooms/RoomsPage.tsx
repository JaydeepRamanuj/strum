import { Plus, Radio } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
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

  const rooms = [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  const live = rooms.filter((r) => isLive(r, nowMs));
  const closed = rooms.filter((r) => !isLive(r, nowMs));
  const hasRoom = rooms.some((r) => r.ownerUid === me?.uid);

  const createButton = (
    <Button onClick={() => setCreating(true)}>
      <Plus className="size-4" aria-hidden />
      Create your room
    </Button>
  );

  const section = (title: string, list: Room[]) =>
    list.length > 0 && (
      <section aria-label={title}>
        <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{title}</h2>
        <ul className="grid gap-2 lg:grid-cols-2">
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
      <PageHeader title="Rooms" subtitle="Listen to the same song at the same time" />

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
        <div className="space-y-6 px-4 pb-6 md:px-8">
          {!hasRoom && createButton}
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
