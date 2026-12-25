import { arrayRemove, arrayUnion, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';

/** Pinned playlists live on `users/{uid}.pinnedPlaylists` (docs/README.md → Data model). */
const userRef = (uid: string) => doc(db, 'users', uid);

export async function setPinned(uid: string, playlistId: string, pinned: boolean): Promise<void> {
  await setDoc(
    userRef(uid),
    { pinnedPlaylists: pinned ? arrayUnion(playlistId) : arrayRemove(playlistId) },
    { merge: true },
  );
}

/**
 * Live list of pinned playlist ids, in the order they were pinned. The user document also holds the
 * saved queue and changes often, so `onNext` is only called when the pins themselves change.
 */
export function subscribePinnedIds(
  uid: string,
  onNext: (ids: string[]) => void,
  onError: (error: Error) => void,
): () => void {
  let last: string | null = null;
  return onSnapshot(
    userRef(uid),
    (snap) => {
      const value: unknown = snap.data()?.pinnedPlaylists;
      const ids = Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [];
      const key = JSON.stringify(ids);
      if (key === last) return;
      last = key;
      onNext(ids);
    },
    (err) => onError(err),
  );
}
