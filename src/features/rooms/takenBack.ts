import type { RoomRequest } from '@/types/room';

/** Tells requests apart. The id alone isn't enough: a slot is used again for the next song. */
export const requestKey = (r: Pick<RoomRequest, 'id' | 'song'>): string => `${r.id}:${r.song.id}`;

/** Requests (`requestKey`) the user took back themselves, so they aren't told those "weren't picked". */
export const takenBack = new Set<string>();
