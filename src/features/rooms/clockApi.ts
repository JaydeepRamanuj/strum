import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';

/** Has the server write its time to `users/{uid}.clockAt` and returns it (ms). */
export async function writeClock(uid: string): Promise<{ savedAtMs: number; readMs: number }> {
  const ref = doc(db, 'users', uid);
  await setDoc(ref, { clockAt: serverTimestamp() }, { merge: true });
  const savedAtMs = Date.now();
  const at = (await getDoc(ref)).data()?.clockAt as { toMillis?: () => number } | undefined;
  if (typeof at?.toMillis !== 'function') throw new Error('No server time');
  return { savedAtMs, readMs: at.toMillis() };
}
