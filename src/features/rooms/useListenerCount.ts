import { useEffect, useState } from 'react';
import { countListeners } from './roomApi';
import { LISTENER_GONE_MS } from './roomSongs';
import { serverNow } from './serverClock';

const COUNT_EVERY_MS = 60_000;

/** The last count of each room, so the sidebar, Home and Rooms don't each ask for it. */
const counted = new Map<string, { at: number; count: Promise<number> }>();

function countOnce(roomId: string): Promise<number> {
  const last = counted.get(roomId);
  if (last && Date.now() - last.at < COUNT_EVERY_MS - 1000) return last.count;
  const count = countListeners(roomId, serverNow() - LISTENER_GONE_MS);
  counted.set(roomId, { at: Date.now(), count });
  count.catch(() => counted.delete(roomId));
  return count;
}

/** How many people are in a live room, about once a minute. Null until known. */
export function useListenerCount(roomId: string, live: boolean): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!live) return;
    let stopped = false;
    const update = () =>
      countOnce(roomId)
        .then((n) => !stopped && setCount(n))
        .catch(() => undefined);
    void update();
    const timer = setInterval(() => void update(), COUNT_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [roomId, live]);
  return live ? count : null;
}
