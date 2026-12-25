import { useLocation } from 'react-router-dom';
import { usePlayerStore } from './playerStore';

/**
 * Whether the queue is shown here, and how to change that. Now Playing opens without it and has its own
 * switch, so looking at the queue there doesn't change the panel next to the other pages.
 */
export function useQueuePanel(): [open: boolean, setOpen: (open: boolean) => void] {
  const nowPlaying = useLocation().pathname === '/now-playing';
  const panel = usePlayerStore((s) => s.queueOpen);
  const overlay = usePlayerStore((s) => s.nowPlayingQueueOpen);
  const { setQueueOpen, setNowPlayingQueueOpen } = usePlayerStore.getState();
  return nowPlaying ? [overlay, setNowPlayingQueueOpen] : [panel, setQueueOpen];
}
