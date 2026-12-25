import clsx from 'clsx';
import {
  EllipsisVertical,
  Headphones,
  ListMusic,
  LogOut,
  Pencil,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { ConfirmModal } from '@/components/ConfirmModal';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { Menu } from '@/components/Menu';
import { SectionHeading } from '@/components/SectionHeading';
import { Spinner } from '@/components/Spinner';
import { toast } from '@/components/toastStore';
import { friendlyError } from '@/lib/errors';
import type { RoomRequest, RoomSession } from '@/types/room';
import type { Song } from '@/types/song';
import { LiveDot } from './LiveDot';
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
import { RoomRequests } from './RoomRequests';
import { RoomTimeline } from './RoomTimeline';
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
  const waiting = requests ?? [];
  const myRequests = waiting.filter((r) => r.uid === me.uid);
  const isHost = (l: { uid: string }) => l.uid === room.ownerUid;
  const present = activeListeners(listeners ?? [], nowMs);
  const here = [...present.filter(isHost), ...present.filter((l) => !isHost(l))];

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
  const about = [
    live
      ? `Live, hosted by ${mine ? 'you' : room.ownerName}`
      : mine
        ? 'Your room'
        : `By ${room.ownerName}`,
    room.genre,
    room.activeTimes && `Usually ${room.activeTimes}`,
  ].filter(Boolean);

  return (
    <div className="pb-7">
      <BackLink
        to="/rooms"
        action={
          mine && (
            <Menu
              align="end"
              trigger={({ toggle }) => (
                <IconButton
                  label="Room options"
                  icon={<EllipsisVertical className="size-4.5" />}
                  onClick={toggle}
                  aria-haspopup="menu"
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
          )
        }
      >
        Rooms
      </BackLink>

      <header className="flex flex-col gap-4 px-4 pt-1.5 pb-1 text-muted md:flex-row md:items-start md:gap-6 md:px-6 md:pt-2 md:pb-1.5">
        <div className="min-w-0 flex-1">
          <h1 className="text-[2rem] leading-tight break-words text-fg md:text-[2.375rem]">
            {room.name}
          </h1>
          <p className="mt-1.5 flex items-baseline gap-2">
            {live && <LiveDot />}
            <span>{about.join('. ')}.</span>
          </p>
          {room.description && <p className="mt-2 max-w-[60ch] text-fg">{room.description}</p>}
          {status && (
            <p role="status" className="mt-1.5 font-medium text-fg">
              {status}
            </p>
          )}
          {here.length > 0 && (
            <section
              aria-label="Listening"
              className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs"
            >
              {here.map((l) => (
                <span
                  key={l.uid}
                  role="img"
                  aria-label={l.uid === me.uid ? 'You' : l.name}
                  title={l.uid === me.uid ? 'You' : l.name}
                  className={clsx(
                    'grid size-8 place-items-center rounded-lg border font-medium',
                    isHost(l)
                      ? 'border-transparent bg-accent text-accent-fg'
                      : 'border-border bg-surface text-fg',
                  )}
                >
                  {l.name.charAt(0).toUpperCase()}
                </span>
              ))}
              <span className="ml-1.5">{here.length} listening</span>
            </section>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-fg">
          {live && !joined && (
            <Button onClick={() => joinRoom(room, me)}>
              <Headphones aria-hidden />
              {mine ? 'Listen' : 'Join room'}
            </Button>
          )}
          {!live && mine && (
            <Button onClick={() => void start()} disabled={busy}>
              <Play className="fill-current" aria-hidden />
              Start room
            </Button>
          )}
          {canRequest && (
            <Button
              onClick={() => setDialog('request')}
              disabled={myRequests.length >= MAX_REQUESTS}
            >
              <Plus aria-hidden />
              Request a song
            </Button>
          )}
          {mine && !session.closing && (
            <Button variant="secondary" onClick={() => setDialog('add')}>
              <Plus aria-hidden />
              Add songs
            </Button>
          )}
          {mine && live && session.closing && (
            <Button onClick={() => void restart()}>
              <RotateCcw aria-hidden />
              Restart room
            </Button>
          )}
          {mine && live && !session.closing && (
            <Button variant="secondary" onClick={() => void stop()}>
              <Square aria-hidden />
              Stop room
            </Button>
          )}
          {joined && !mine && (
            <Button variant="secondary" onClick={leaveRoom}>
              <LogOut aria-hidden />
              Leave
            </Button>
          )}
        </div>
      </header>
      {canRequest && myRequests.length >= MAX_REQUESTS && (
        <p className="px-4 pt-2 text-xs text-muted md:px-6">
          You have {MAX_REQUESTS} requests waiting. You can ask again once one is answered.
        </p>
      )}

      {live && mine && (
        <RoomRequests
          requests={waiting}
          onAccept={session.closing ? undefined : (r) => void accept(r)}
          onRemove={drop}
        />
      )}

      {session.songs.length > 0 ? (
        <section aria-label="Schedule">
          <SectionHeading
            action={!live && <span className="text-xs text-muted">Times if you start now</span>}
          >
            Schedule
          </SectionHeading>
          <RoomTimeline
            session={session}
            previous={at && at.index > 0 ? room.songs[at.index - 1] : null}
            nowMs={nowMs}
            meUid={me.uid}
            hostName={mine ? null : room.ownerName}
            waiting={mine ? [] : myRequests}
            onTakeBack={drop}
            onSkip={mine && !session.closing ? () => void change(skipSong) : undefined}
            onMove={
              mine && !session.closing
                ? (songId, overId) => void change((s, now) => moveUpcoming(s, songId, overId, now))
                : undefined
            }
            onRemove={
              mine && !session.closing
                ? (songId) => void change((s, now) => removeUpcoming(s, songId, now))
                : undefined
            }
          />
        </section>
      ) : (
        <EmptyState
          icon={mine ? <ListMusic /> : <Radio />}
          title={mine ? 'No songs in the room yet' : 'Nothing playing'}
          description={
            mine
              ? 'Queue some songs, and friends can listen along and request more.'
              : 'This room shows up as live on Home when it opens again.'
          }
        />
      )}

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
