import {
  collection,
  doc,
  documentId,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { trendingDayId, trendingDayIds, type DayCounts } from './trending';

/** Adds one play of a public song to today's shared count (docs/README.md → Trending). */
export async function recordTrendingPlay(songId: string): Promise<void> {
  await setDoc(
    doc(db, 'trendingDays', trendingDayId(Date.now())),
    { counts: { [songId]: increment(1) }, lastSongId: songId, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

/** Live play counts for the last 7 days, today first. Null for days without plays. */
export function subscribeTrending(
  onNext: (days: (DayCounts | null)[]) => void,
  onError: (error: Error) => void,
): () => void {
  const ids = trendingDayIds(Date.now());
  const q = query(collection(db, 'trendingDays'), where(documentId(), 'in', ids));
  return onSnapshot(
    q,
    (snap) => {
      const byDay = new Map(
        snap.docs.map((d) => [d.id, (d.data().counts ?? null) as DayCounts | null]),
      );
      onNext(ids.map((id) => byDay.get(id) ?? null));
    },
    (err) => onError(err),
  );
}
