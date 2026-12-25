import { Outlet } from 'react-router-dom';
import { usePlayerLifecycle } from '@/features/player/usePlayerLifecycle';
import { RoomHost } from '@/features/rooms/RoomHost';
import { usePlayCounting } from '@/features/stats/usePlayCounting';

/**
 * What the player needs on every signed-in page. Now Playing sits outside `AppLayout`, so these
 * live here: otherwise plays wouldn't count, and the queue wouldn't be saved, while it is open.
 */
export function PlayerSession() {
  usePlayerLifecycle();
  usePlayCounting();
  return (
    <>
      <Outlet />
      <RoomHost />
    </>
  );
}
