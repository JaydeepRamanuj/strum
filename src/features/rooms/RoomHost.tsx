import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { usePlayerStore } from '@/features/player/playerStore';
import type { RoomRequest } from '@/types/room';
import { leaveRoom, useRoomSession } from './roomSession';
import { requestKey, takenBack } from './takenBack';
import { useRoomRequests } from './useRoomData';

const REQUEST_TOAST_MS = 8_000;

/**
 * Mounted on every signed-in page: says when the room has closed, tells the room's owner about new
 * requests and the last song, and tells listeners what became of their requests.
 */
export function RoomHost() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const navigate = useNavigate();
  const roomId = useRoomSession((s) => s.roomId);
  const ended = useRoomSession((s) => s.ended);
  const dismissEnded = useRoomSession((s) => s.dismissEnded);
  const closing = useRoomSession((s) => s.room?.closing === true);
  const mine = roomId !== null && roomId === uid;
  const { data: requests } = useRoomRequests(roomId);
  const seen = useRef<{ roomId: string; requests: RoomRequest[] } | null>(null);
  const lastSong = usePlayerStore((s) => s.roomId !== null && s.index === s.queue.length - 1);

  const hasOwnQueue = usePlayerStore((s) => s.queue.length > 0);

  // Signing out (or losing access) leaves the room.
  useEffect(() => () => leaveRoom(), []);

  useEffect(() => {
    if (mine && lastSong && !closing) {
      toast.info('Last song in your room. Add more to keep it open.');
    }
  }, [mine, lastSong, closing]);

  useEffect(() => {
    if (!roomId || !requests) {
      seen.current = null;
      return;
    }
    const before = seen.current?.roomId === roomId ? seen.current.requests : null;
    seen.current = { roomId, requests };
    // Requests that were already there on joining aren't news.
    if (!before) return;

    if (mine) {
      const known = new Set(before.map(requestKey));
      for (const r of requests.filter((x) => !known.has(requestKey(x)))) {
        toast.withAction(
          `${r.name} requested “${r.song.title}”`,
          { label: 'View', onClick: () => navigate(`/rooms/${roomId}`) },
          REQUEST_TOAST_MS,
        );
      }
      return;
    }
    const left = new Set(requests.map(requestKey));
    for (const r of before.filter((x) => x.uid === uid && !left.has(requestKey(x)))) {
      if (takenBack.delete(requestKey(r))) continue;
      // The queue arrives separately; give it a moment before deciding.
      setTimeout(() => {
        const { room } = useRoomSession.getState();
        if (room?.id !== roomId) return;
        if (room.songs.some((s) => s.id === r.song.id)) {
          toast.success(`“${r.song.title}” is in the queue`);
        } else {
          toast.info(`“${r.song.title}” wasn't picked this time`);
        }
      }, 1500);
    }
  }, [roomId, requests, mine, uid, navigate]);

  if (!ended) return null;
  const byMe = ended.ownerUid === uid;
  const why =
    ended.reason === 'ranOut'
      ? 'The queue ran out of songs.'
      : byMe
        ? 'You closed your room.'
        : 'Thanks for listening. The room will show as live when it opens again.';

  return (
    <Modal
      open
      onClose={dismissEnded}
      title={`“${ended.name}” is closed`}
      footer={<Button onClick={dismissEnded}>OK</Button>}
    >
      <p className="text-sm text-muted">
        {why}
        {hasOwnQueue && ' Your own queue is back where you left it.'}
      </p>
    </Modal>
  );
}
