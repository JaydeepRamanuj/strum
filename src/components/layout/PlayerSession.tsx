import { Outlet } from 'react-router-dom';
import { usePlayerLifecycle } from '@/features/player/usePlayerLifecycle';
import { usePodcastSession } from '@/features/podcasts/usePodcastSession';
import { usePodcastUploads } from '@/features/podcasts/usePodcastUploads';
import { RoomHost } from '@/features/rooms/RoomHost';
import { usePlayCounting } from '@/features/stats/usePlayCounting';
import { useCoverPalette } from '@/features/theme/useCoverPalette';

/** What the player needs on every signed-in page, whatever is on screen. */
export function PlayerSession() {
  usePodcastSession();
  usePodcastUploads();
  usePlayerLifecycle();
  usePlayCounting();
  useCoverPalette();
  return (
    <>
      <Outlet />
      <RoomHost />
    </>
  );
}
