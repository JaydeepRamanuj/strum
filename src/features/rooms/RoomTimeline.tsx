import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import clsx from 'clsx';
import { GripVertical, SkipForward, X } from 'lucide-react';
import type { CSSProperties, ReactNode, Ref } from 'react';
import { Cover } from '@/components/Cover';
import { IconButton } from '@/components/IconButton';
import { Waveform } from '@/features/player/Waveform';
import { formatDuration } from '@/lib/formatters';
import type { RoomRequest, RoomSession, RoomSong } from '@/types/room';
import { formatClock, startTimes } from './roomSchedule';

interface RoomTimelineProps {
  /** Begins with the current song when the room is live (see `currentSession`). */
  session: RoomSession;
  /** The song that played before the current one, if it is still known. */
  previous: RoomSong | null;
  /** Server time. */
  nowMs: number;
  meUid: string;
  /** Whose room it is; null when it is the user's own. */
  hostName: string | null;
  /** The user's own requests that haven't been answered. */
  waiting: RoomRequest[];
  onTakeBack: (request: RoomRequest) => void;
  /** These three are for the room's owner. */
  onSkip?: () => void;
  onMove?: (songId: string, overId: string) => void;
  onRemove?: (songId: string) => void;
}

type Look = 'past' | 'now' | 'next' | 'waiting' | 'end';

interface EntryProps {
  look: Look;
  time: string;
  song?: RoomSong;
  children: ReactNode;
  action?: ReactNode;
  first?: boolean;
  rowRef?: Ref<HTMLLIElement>;
  style?: CSSProperties;
  dragging?: boolean;
}

/** One point on the timeline: the time, a dot on the line, and what happens. */
function Entry({ look, time, song, children, action, first, rowRef, style, dragging }: EntryProps) {
  const now = look === 'now';
  return (
    <li
      ref={rowRef}
      style={style}
      className={clsx(
        'relative grid grid-cols-[3.875rem_9px_2.5rem_minmax(0,1fr)_auto] gap-3 pr-2.5 pl-4 md:gap-3.5 md:pr-4.5 md:pl-6',
        now ? 'items-start bg-tint py-3.5' : 'items-center bg-bg py-2.5',
        dragging && 'z-10 bg-surface! shadow-pop',
      )}
    >
      {/* The line, from the first dot to the last. */}
      <span
        aria-hidden
        className={clsx(
          'absolute left-[calc(1rem+3.875rem+0.75rem+4px)] w-px bg-border md:left-[calc(1.5rem+3.875rem+0.875rem+4px)]',
          first ? (now ? 'top-6' : 'top-1/2') : 'top-0',
          look === 'end' ? 'bottom-1/2' : 'bottom-0',
        )}
      />
      <span
        className={clsx(
          'text-xs whitespace-nowrap tabular-nums',
          now ? 'pt-px font-medium' : 'text-muted',
        )}
      >
        {time}
      </span>
      <span
        aria-hidden
        className={clsx(
          'relative size-[9px] rounded-full border-2',
          now ? 'mt-[5px] border-accent bg-accent ring-4 ring-accent/22' : 'border-muted bg-bg',
          look === 'waiting' && 'border-dashed',
        )}
      />
      {song && (
        <Cover
          src={song.coverUrl}
          seed={song.id}
          className={clsx('size-10', look === 'past' && 'opacity-50')}
        />
      )}
      <div className={clsx('min-w-0', !song && 'col-span-3', look === 'past' && 'text-muted')}>
        {children}
      </div>
      {action}
    </li>
  );
}

function SongText({ song, meUid }: { song: RoomSong; meUid: string }) {
  const by = song.requestedBy;
  return (
    <>
      <p className="truncate font-medium">{song.title}</p>
      <p className="text-xs break-words text-muted">
        {song.artist}
        {by && `, asked for by ${by.uid === meUid ? 'you' : by.name}`}
      </p>
    </>
  );
}

interface MovableProps {
  song: RoomSong;
  time: string;
  first: boolean;
  onRemove: (songId: string) => void;
  children: ReactNode;
}

/** A song that hasn't played yet, as the room's owner sees it: to drag or remove. */
function Movable({ song, time, first, onRemove, children }: MovableProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: song.id,
  });
  return (
    <Entry
      look="next"
      time={time}
      song={song}
      first={first}
      dragging={isDragging}
      rowRef={setNodeRef}
      style={{
        transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
        transition,
      }}
      action={
        <span className="flex items-center">
          <IconButton
            label={`Remove ${song.title}`}
            icon={<X className="size-4" />}
            onClick={() => onRemove(song.id)}
          />
          <button
            type="button"
            aria-label={`Reorder ${song.title}`}
            className="grid h-10 w-6.5 cursor-grab touch-none place-items-center rounded-md text-muted hover:text-fg"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
        </span>
      }
    >
      {children}
    </Entry>
  );
}

/** A room as a schedule: what played, what is on now, what comes next and when. */
export function RoomTimeline({
  session,
  previous,
  nowMs,
  meUid,
  hostName,
  waiting,
  onTakeBack,
  onSkip,
  onMove,
  onRemove,
}: RoomTimelineProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const live = session.startedAtMs !== null;
  const times = startTimes(session, nowMs);
  const current = live ? session.songs[0] : null;
  const upcoming = live ? session.songs.slice(1) : session.songs;
  const positionSec = Math.max(0, (nowMs - times[0]) / 1000);

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) onMove?.(String(e.active.id), String(e.over.id));
  };

  const rows = upcoming.map((song, i) => {
    const at = {
      song,
      time: formatClock(times[live ? i + 1 : i]),
      first: !live && i === 0,
      children: <SongText song={song} meUid={meUid} />,
    };
    return onRemove ? (
      <Movable key={song.id} {...at} onRemove={onRemove} />
    ) : (
      <Entry key={song.id} look="next" {...at} />
    );
  });
  const next = onMove ? (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={upcoming.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        {rows}
      </SortableContext>
    </DndContext>
  ) : (
    rows
  );

  return (
    <ol>
      {previous && (
        <Entry
          look="past"
          first
          song={previous}
          time={formatClock(times[0] - Math.max(1, previous.durationSec) * 1000)}
        >
          <SongText song={previous} meUid={meUid} />
        </Entry>
      )}

      {current && (
        <Entry
          look="now"
          first={!previous}
          song={current}
          time={formatClock(times[0])}
          action={
            onSkip && (
              <IconButton
                label="Skip this song"
                className="text-fg!"
                icon={<SkipForward className="size-4.5 fill-current" />}
                onClick={onSkip}
              />
            )
          }
        >
          <section aria-label="Now playing">
            <SongText song={current} meUid={meUid} />
            <Waveform
              songId={current.id}
              bars={78}
              progress={positionSec / Math.max(1, current.durationSec)}
              className="mt-2.5 h-9"
            />
            <p className="mt-1.5 flex justify-between text-xs text-muted tabular-nums">
              <span>{formatDuration(Math.min(positionSec, current.durationSec))}</span>
              <span>{formatDuration(current.durationSec)}</span>
            </p>
          </section>
        </Entry>
      )}

      {next}

      {waiting.map((request) => (
        <Entry
          key={request.id}
          look="waiting"
          time="Waiting"
          song={request.song}
          action={
            <IconButton
              label={`Take back ${request.song.title}`}
              icon={<X className="size-4" />}
              onClick={() => onTakeBack(request)}
            />
          }
        >
          <p className="truncate font-medium">{request.song.title}</p>
          <p className="text-xs text-muted">
            {hostName ? `You asked ${hostName} for this` : 'Waiting for an answer'}
          </p>
        </Entry>
      ))}

      <Entry look="end" time={formatClock(times.at(-1)!)}>
        <p className="text-xs text-muted">
          {session.closing
            ? 'Room closes'
            : `Room closes unless ${hostName ?? 'you'} ${hostName ? 'adds' : 'add'} more`}
        </p>
      </Entry>
    </ol>
  );
}
