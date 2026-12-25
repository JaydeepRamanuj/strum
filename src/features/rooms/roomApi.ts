import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import type {
  Room,
  RoomDetails,
  RoomListener,
  RoomRequest,
  RoomSession,
  RoomSong,
} from '@/types/room';
import type { SongOwner } from '@/types/song';

/** `rooms/{ownerUid}` with `requests` and `listeners` (docs/README.md → Data model). */
const roomsRef = () => collection(db, 'rooms');
const roomRef = (id: string) => doc(db, 'rooms', id);
const requestsRef = (id: string) => collection(db, 'rooms', id, 'requests');
const requestRef = (id: string, requestId: string) => doc(db, 'rooms', id, 'requests', requestId);
const listenersRef = (id: string) => collection(db, 'rooms', id, 'listeners');
const listenerRef = (id: string, uid: string) => doc(db, 'rooms', id, 'listeners', uid);

const millis = (value: unknown): number => {
  const at = value as { toMillis?: () => number } | null | undefined;
  return typeof at?.toMillis === 'function' ? at.toMillis() : 0;
};

export function toRoom(id: string, data: DocumentData): Room {
  return {
    id,
    ownerUid: data.ownerUid,
    ownerName: data.ownerName || 'A friend',
    name: data.name ?? '',
    genre: data.genre ?? '',
    description: data.description ?? null,
    activeTimes: data.activeTimes ?? '',
    songs: Array.isArray(data.songs) ? data.songs : [],
    startedAtMs: typeof data.startedAtMs === 'number' ? data.startedAtMs : null,
    closing: data.closing === true,
    createdAt: data.createdAt ?? null,
  };
}

/** Live list of everyone's rooms, open or closed. */
export function subscribeRooms(
  onNext: (rooms: Room[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    roomsRef(),
    (snap) => onNext(snap.docs.map((d) => toRoom(d.id, d.data()))),
    (err) => onError(err),
  );
}

/** Live view of one room. Null when it doesn't exist (any more). */
export function subscribeRoom(
  id: string,
  onNext: (room: Room | null) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    roomRef(id),
    (snap) => onNext(snap.exists() ? toRoom(snap.id, snap.data()) : null),
    (err) => onError(err),
  );
}

/** Creates the user's room. It starts empty and closed. */
export async function createRoom(owner: SongOwner, details: RoomDetails): Promise<void> {
  await setDoc(roomRef(owner.uid), {
    ownerUid: owner.uid,
    ownerName: owner.name,
    ...details,
    songs: [],
    startedAtMs: null,
    closing: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateRoomDetails(id: string, details: RoomDetails): Promise<void> {
  await updateDoc(roomRef(id), { ...details, updatedAt: serverTimestamp() });
}

const sessionFields = ({ songs, startedAtMs, closing }: RoomSession) => ({
  songs,
  startedAtMs,
  closing,
  updatedAt: serverTimestamp(),
});

/** Saves what is playing and queued. Only the room's owner can. */
export async function saveSession(id: string, session: RoomSession): Promise<void> {
  await updateDoc(roomRef(id), sessionFields(session));
}

async function deleteAllRequests(id: string): Promise<void> {
  const snap = await getDocs(requestsRef(id));
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
}

/** Starts the room. Requests left from last time are cleared first. */
export async function openRoom(id: string, session: RoomSession): Promise<void> {
  await deleteAllRequests(id);
  await saveSession(id, session);
}

export async function deleteRoom(id: string): Promise<void> {
  await deleteAllRequests(id);
  await deleteDoc(roomRef(id));
}

/** Live list of songs listeners asked for, oldest first. */
export function subscribeRequests(
  id: string,
  onNext: (requests: RoomRequest[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    requestsRef(id),
    (snap) =>
      onNext(
        snap.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              uid: data.uid,
              name: data.name || 'A friend',
              song: data.song,
              createdAtMs: millis(data.createdAt),
            };
          })
          .sort((a, b) => a.createdAtMs - b.createdAtMs),
      ),
    (err) => onError(err),
  );
}

/** Asks for a song. `requestId` is one of the user's free slots (see `freeRequestSlots`). */
export async function addRequest(
  id: string,
  requestId: string,
  me: SongOwner,
  song: RoomSong,
): Promise<void> {
  await setDoc(requestRef(id, requestId), {
    uid: me.uid,
    name: me.name,
    song,
    createdAt: serverTimestamp(),
  });
}

/** Declines a request (the room's owner) or takes it back (whoever asked). */
export async function removeRequest(id: string, requestId: string): Promise<void> {
  await deleteDoc(requestRef(id, requestId));
}

/** Puts a requested song in the queue and clears the request, together. */
export async function acceptRequest(
  id: string,
  requestId: string,
  session: RoomSession,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(roomRef(id), sessionFields(session));
  batch.delete(requestRef(id, requestId));
  await batch.commit();
}

/** Says the user is (still) listening. */
export async function markListening(id: string, me: SongOwner): Promise<void> {
  await setDoc(listenerRef(id, me.uid), { name: me.name, seenAt: serverTimestamp() });
}

export async function stopListening(id: string, uid: string): Promise<void> {
  await deleteDoc(listenerRef(id, uid));
}

/** Live list of who has been listening, including people who left without saying so. */
export function subscribeListeners(
  id: string,
  onNext: (listeners: RoomListener[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    listenersRef(id),
    (snap) =>
      onNext(
        snap.docs.map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return { uid: d.id, name: data.name || 'A friend', seenAtMs: millis(data.seenAt) };
        }),
      ),
    (err) => onError(err),
  );
}

/** How many people have been listening since `sinceMs`. One read, for the list of rooms. */
export async function countListeners(id: string, sinceMs: number): Promise<number> {
  const recent = query(listenersRef(id), where('seenAt', '>', Timestamp.fromMillis(sinceMs)));
  return (await getCountFromServer(recent)).data().count;
}
