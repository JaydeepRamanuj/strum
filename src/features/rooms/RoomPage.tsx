import {
  ArrowLeft,
  Clock,
  EllipsisVertical,
  Headphones,
  LogOut,
  Pencil,
  Play,
  Plus,
  Radio,
  RotateCcw,
  SkipForward,
  Square,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Cover } from '@/components/Cover';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { Menu } from '@/components/Menu';
import { Spinner } from '@/components/Spinner';
import { toast } from '@/components/toastStore';
import { friendlyError } from '@/lib/errors';
import { formatDuration } from '@/lib/formatters';
import type { RoomRequest, RoomSession } from '@/types/room';
import type { Song } from '@/types/song';
import { LiveBadge } from './LiveBadge';
import {
  acceptRequest,
  addRequest,
  deleteRoom,
  openRoom,
  removeRequest,
  saveSession,
  updateRoomDetails,
} from './roomApi';
import { RoomDetailsDialog } from './RoomDetailsDialog';
import { RoomQueue } from './RoomQueue';
import { RoomRequests } from './RoomRequests';
import { joinRoom, leaveRoom, useRoomSession } from './roomSession';
import { activeListeners, freeRequestSlots, MAX_REQUESTS, toRoomSong } from './roomSongs';
import {
  addSongs,
  currentSession,
  MAX_ROOM_SONGS,
  moveUpcoming,
  removeUpcoming,
  reopenSession,
  roomPosition,
  skipSong,
  startSession,
  stopSession,
} from './roomTimeline';
import { serverNow } from './serverClock';
import { SongPickerDialog } from './SongPickerDialog';
import { droppedByStop, rememberStopped } from './stoppedQueue';
import { requestKey, takenBack } from './takenBack';
import { useMe } from './useMe';
import { useRoom, useRoomListeners, useRoomRequests, useServerNow } from './useRoomData';

type Dialog = 'add' | 'request' | 'edit' | 'delete';

const TRY_AGAIN = "Couldn't do that. Check your connection and try again.";

/** One room: what is playing, what is next, who is listening, and requests. */
export function RoomPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const me = useMe();
  const nowMs = useServerNow();
  const { data: room, loading, error } = useRoom(id);
  const joined = useRoomSession((s) => s.roomId === id);
  const at = room ? roomPosition(room, nowMs) : null;
  const live = at !== null;
  const { data: requests } = useRoomRequests(live ? id : null);
  const { data: listeners } = useRoomListeners(live ? id : null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading || !me) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Loading room" />
      </div>
    );
  }

  if (!room) {
    return (
      <EmptyState
        icon={<Radio />}
        title={error ? "Couldn't load this room" : "This room doesn't exist any more"}
        description={error ? 'Check your connection and try again.' : undefined}
        action={
          <Button variant="secondary" onClick={() => navigate('/rooms')}>
            Back to rooms
          </Button>
        }
      />
    );
  }

  const mine = room.ownerUid === me.uid;
  const session = currentSession(room, nowMs);
  const playing = live ? session.songs[0] : null;
  const upcoming = live ? session.songs.slice(1) : session.songs;
  const waiting = requests ?? [];
  const myRequests = waiting.filter((r) => r.uid === me.uid);
  const here = activeListeners(listeners ?? [], nowMs);

  /** Saves a change to the music, worked out from the room as it is right now. */
  const change = async (edit: (session: RoomSession, now: number) => RoomSession) => {
    try {
      await saveSession(room.id, edit(room, serverNow()));
      return true;
    } catch (err) {
      toast.error(friendlyError(err, TRY_AGAIN));
      return false;
    }
  };

  const start = async () => {
    if (session.songs.length === 0) {
      setDialog('add');
      return;
    }
    setBusy(true);
    try {
      const started = startSession(room, serverNow());
      // Save first, then join in the same click: browsers only start sound straight from one.
      const saving = openRoom(room.id, started);
      joinRoom({ ...room, ...started }, me, { starting: true });
      await saving;
    } catch (err) {
      leaveRoom();
      // The change being undone can look like the room closing; the error says what happened.
      useRoomSession.getState().dismissEnded();
      toast.error(
        friendlyError(err, "Couldn't start the room. Check your connection and try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    const stopped = await change((s, now) => {
      const closing = stopSession(s, now);
      rememberStopped(closing, currentSession(s, now).songs.slice(1));
      return closing;
    });
    if (stopped) toast.info('Your room closes when this song ends');
  };

  const restart = async () => {
    if (await change((s, now) => reopenSession(s, droppedByStop(s), now))) {
      toast.success('Your room is open again');
    }
  };

  const accept = async (request: RoomRequest) => {
    const song = { ...request.song, requestedBy: { uid: request.uid, name: request.name } };
    try {
      await acceptRequest(room.id, request.id, addSongs(room, [song], serverNow()));
    } catch (err) {
      toast.error(friendlyError(err, TRY_AGAIN));
    }
  };

  const drop = (request: RoomRequest) => {
    if (request.uid === me.uid) takenBack.add(requestKey(request));
    removeRequest(room.id, request.id).catch(() => toast.error(TRY_AGAIN));
  };

  const add = async (songs: Song[]) => {
    const list = songs.map((s) => toRoomSong(s, me, null));
    await saveSession(room.id, addSongs(room, list, serverNow()));
  };

  const request = async (songs: Song[]) => {
    const slots = freeRequestSlots(me.uid, waiting);
    for (const [i, song] of songs.slice(0, slots.length).entries()) {
      await addRequest(room.id, slots[i], me, toRoomSong(song, me, null));
    }
    toast.success(`Asked ${room.ownerName} to play ${songs.length === 1 ? 'it' : 'them'}`);
  };

  const canRequest = joined && live && !mine && !session.closing;
  const status = live
    ? session.closing
      ? 'Closing after this song'
      : null
    : mine
      ? session.songs.length > 0
        ? 'Closed. Press Start room when you’re ready.'
        : 'Closed. Add some songs, then start the room.'
      : 'Closed right now';

  return (
    <div className="px-4 pt-4 pb-6 md:px-8">
      <Link to="/rooms" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden />
        Rooms
      </Link>

      <header className="pt-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-3xl font-bold break-words">
              <span className="min-w-0">{room.name}</span>
              {live && <LiveBadge />}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {[mine ? 'Your room' : `By ${room.ownerName}`, room.genre]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {mine && (
            <Menu
              align="end"
              trigger={({ toggle }) => (
                <IconButton
                  label="Room options"
                  icon={<EllipsisVertical className="size-5" />}
                  onClick={toggle}
                />
              )}
              items={[
                { label: 'Edit details', icon: <Pencil />, onSelect: () => setDialog('edit') },
                {
                  label: 'Delete room',
                  icon: <Trash2 />,
                  danger: true,
                  onSelect: () => setDialog('delete'),
                },
              ]}
            />
          )}
        </div>
        {room.activeTimes && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <Clock className="size-3.5 shrink-0" aria-hidden />
            Usually {room.activeTimes}
          </p>
        )}
        {room.description && <p className="mt-2 text-sm text-muted">{room.description}</p>}
        {status && (
          <p role="status" className="mt-2 text-sm font-medium">
            {status}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {live && !joined && (
            <Button onClick={() => joinRoom(room, me)}>
              <Headphones className="size-4" aria-hidden />
              {mine ? 'Listen' : 'Join room'}
            </Button>
          )}
          {!live && mine && (
            <Button onClick={() => void start()} disabled={busy}>
              <Play className="size-4" aria-hidden />
              Start room
            </Button>
          )}
          {canRequest && (
            <Button
              onClick={() => setDialog('request')}
              disabled={myRequests.length >= MAX_REQUESTS}
            >
              <Plus className="size-4" aria-hidden />
              Request a song
            </Button>
          )}
          {mine && !session.closing && (
            <Button variant="secondary" onClick={() => setDialog('add')}>
              <Plus className="size-4" aria-hidden />
              Add songs
            </Button>
          )}
          {mine && live && session.closing && (
            <Button onClick={() => void restart()}>
              <RotateCcw className="size-4" aria-hidden />
              Restart room
            </Button>
          )}
          {mine && live && !session.closing && (
            <Button variant="secondary" onClick={() => void stop()}>
              <Square className="size-4" aria-hidden />
              Stop room
            </Button>
          )}
          {joined && !mine && (
            <Button variant="secondary" onClick={leaveRoom}>
              <LogOut className="size-4" aria-hidden />
              Leave
            </Button>
          )}
        </div>
        {canRequest && myRequests.length >= MAX_REQUESTS && (
          <p className="mt-2 text-xs text-muted">
            You have {MAX_REQUESTS} requests waiting. You can ask again once one is answered.
          </p>
        )}
      </header>

      <div className="mt-6 space-y-6">
        {playing && at && (
          <section aria-label="Now playing">
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">
              Now playing
            </h2>
            <div className="flex items-center gap-4 rounded-xl bg-surface-2 p-3">
              <Cover src={playing.coverUrl} seed={playing.id} className="size-16" rounded="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{playing.title}</p>
                <p className="truncate text-sm text-muted">
                  {[
                    playing.artist,
                    playing.requestedBy && `Requested by ${playing.requestedBy.name}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted tabular-nums">
                  <span>{formatDuration(at.positionSec)}</span>
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface" aria-hidden>
                    <span
                      className="block h-full bg-accent"
                      style={{
                        width: `${Math.min(100, (at.positionSec / Math.max(1, playing.durationSec)) * 100)}%`,
                      }}
                    />
                  </span>
                  <span>{formatDuration(playing.durationSec)}</span>
                </div>
              </div>
              {mine && !session.closing && (
                <IconButton
                  label="Skip this song"
                  icon={<SkipForward className="size-5" />}
                  onClick={() => void change(skipSong)}
                />
              )}
            </div>
          </section>
        )}

        {live && (
          <RoomRequests
            title={mine ? 'Requests' : 'Your requests'}
            requests={mine ? waiting : myRequests}
            onAccept={mine && !session.closing ? (r) => void accept(r) : undefined}
            onRemove={drop}
          />
        )}

        {!session.closing && (upcoming.length > 0 || live) && (
          <section aria-label="Up next">
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">
              Up next
            </h2>
            {upcoming.length === 0 ? (
              <p className="px-2 text-sm text-muted">
                {mine
                  ? 'This is the last song. Add more, or the room closes when it ends.'
                  : 'This is the last song in the queue.'}
              </p>
            ) : (
              <RoomQueue
                songs={upcoming}
                onMove={
                  mine
                    ? (songId, overId) =>
                        void change((s, now) => moveUpcoming(s, songId, overId, now))
                    : undefined
                }
                onRemove={
                  mine
                    ? (songId) => void change((s, now) => removeUpcoming(s, songId, now))
                    : undefined
                }
              />
            )}
          </section>
        )}

        {here.length > 0 && (
          <section aria-label="Listening">
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">
              {here.length} listening
            </h2>
            <p className="text-sm text-muted">
              {here.map((l) => (l.uid === me.uid ? 'You' : l.name)).join(', ')}
            </p>
          </section>
        )}
      </div>

      {dialog === 'add' && (
        <SongPickerDialog
          title="Add songs"
          verb="Add"
          excludeIds={session.songs.map((s) => s.id)}
          max={Math.max(0, MAX_ROOM_SONGS - session.songs.length)}
          pickWholePlaylists
          onPick={add}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'request' && (
        <SongPickerDialog
          title="Request a song"
          verb="Request"
          excludeIds={[...session.songs, ...waiting.map((r) => r.song)].map((s) => s.id)}
          max={MAX_REQUESTS - myRequests.length}
          onPick={request}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'edit' && (
        <RoomDetailsDialog
          title="Edit details"
          submitLabel="Save"
          initial={room}
          onClose={() => setDialog(null)}
          onSubmit={(details) => updateRoomDetails(room.id, details)}
        />
      )}
      {dialog === 'delete' && (
        <ConfirmModal
          open
          title={`Delete “${room.name}”?`}
          description={
            live
              ? 'The music stops for everyone listening. You can create a new room later.'
              : 'You can create a new room later.'
          }
          confirmLabel="Delete room"
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            if (joined) leaveRoom();
            await deleteRoom(room.id);
            navigate('/rooms');
          }}
        />
      )}
    </div>
  );
}
