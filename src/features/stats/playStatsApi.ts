import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '@/config/firebase';

/** `users/{uid}/playStats/{songId}` (docs/README.md → Data model). */
export interface PlayStat {
  songId: string;
  count: number;
  lastPlayedAtMs: number;
}

/** Most played first (My top songs), or most recently played first (Recently played). */
export type PlayStatOrder = 'count' | 'lastPlayedAt';

/**
 * Stats are read this many at a time. Songs that were deleted or made private are filtered out
 * afterwards, so this is more than the 10 or 30 the page shows.
 */
const FETCH_COUNT: Record<PlayStatOrder, number> = { count: 25, lastPlayedAt: 60 };

const statRef = (uid: string, songId: string) => doc(db, 'users', uid, 'playStats', songId);

/** Adds one play. Creates the doc on the first play. */
export async function recordPlay(uid: string, songId: string): Promise<void> {
  await setDoc(
    statRef(uid, songId),
    { count: increment(1), lastPlayedAt: serverTimestamp() },
    { merge: true },
  );
}

/** Live list of the user's most played, or most recently played, songs. */
export function subscribePlayStats(
  uid: string,
  order: PlayStatOrder,
  onNext: (stats: PlayStat[]) => void,
  onError: (error: Error) => void,
): () => void {
  const q = query(
    collection(db, 'users', uid, 'playStats'),
    orderBy(order, 'desc'),
    limit(FETCH_COUNT[order]),
  );
  return onSnapshot(
    q,
    (snap) =>
      onNext(
        snap.docs.map((d) => {
          // A play saved a moment ago has no server time yet: use this device's time for it.
          const data = d.data({ serverTimestamps: 'estimate' });
          const at = data.lastPlayedAt as { toMillis?: () => number } | null | undefined;
          return {
            songId: d.id,
            count: typeof data.count === 'number' ? data.count : 0,
            lastPlayedAtMs: typeof at?.toMillis === 'function' ? at.toMillis() : 0,
          };
        }),
      ),
    (err) => onError(err),
  );
}
