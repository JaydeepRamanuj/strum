import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { QueueRow } from '@/features/player/QueueRow';
import type { RoomSong } from '@/types/room';
import { toPlayerSong } from './roomSongs';

interface RoomQueueProps {
  songs: RoomSong[];
  /** Left out for listeners, who can only look. */
  onMove?: (songId: string, overId: string) => void;
  onRemove?: (songId: string) => void;
}

/** Songs coming up in a room. The owner can drag and remove them. */
export function RoomQueue({ songs, onMove, onRemove }: RoomQueueProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) onMove?.(String(e.active.id), String(e.over.id));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={songs.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-0.5">
          {songs.map((song) => (
            <QueueRow
              key={song.id}
              id={song.id}
              song={toPlayerSong(song)}
              note={song.requestedBy ? `Requested by ${song.requestedBy.name}` : undefined}
              readOnly={!onRemove}
              onRemove={() => onRemove?.(song.id)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
