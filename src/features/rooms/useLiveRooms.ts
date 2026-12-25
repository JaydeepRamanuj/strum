import type { Room, RoomSong } from '@/types/room';
import { roomPosition } from './roomTimeline';
import { useMe } from './useMe';
import { useRooms, useServerNow } from './useRoomData';

export interface LiveRoom {
  room: Room;
  song: RoomSong;
}

/** The rooms that are playing right now, with their current song. */
export function useLiveRooms(): LiveRoom[] {
  const me = useMe();
  const { data } = useRooms(me?.uid ?? null);
  const nowMs = useServerNow();
  return (data ?? []).flatMap((room) => {
    const at = roomPosition(room, nowMs);
    return at ? [{ room, song: room.songs[at.index] }] : [];
  });
}
