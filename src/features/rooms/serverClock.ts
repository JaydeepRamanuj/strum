import { writeClock } from './clockApi';

/** Compared again after this long, in case the device's clock is changed. */
const FRESH_MS = 10 * 60 * 1000;

let offsetMs = 0;
let syncedAt: number | null = null;
let running: Promise<void> | null = null;

/** The time on the server (ms). Rooms use it so phones with a wrong clock still play together. */
export const serverNow = (): number => Date.now() + offsetMs;

/**
 * Compares this device's clock with the server's. If it can't (offline), the device's own clock is
 * used, which is right on most phones.
 */
export function syncServerClock(uid: string): Promise<void> {
  if (running) return running;
  if (syncedAt !== null && Date.now() - syncedAt < FRESH_MS) return Promise.resolve();
  const sentAt = Date.now();
  running = writeClock(uid)
    .then(({ savedAtMs, readMs }) => {
      // The server stamped the write about half way between sending it and hearing back.
      offsetMs = readMs - (sentAt + savedAtMs) / 2;
      syncedAt = Date.now();
    })
    .catch(() => undefined)
    .finally(() => {
      running = null;
    });
  return running;
}
