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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { X } from 'lucide-react';
import { useMemo } from 'react';
import { textLinkClass } from '@/components/fieldStyles';
import { IconButton } from '@/components/IconButton';
import { episodeLine } from '@/features/podcasts/episodeSongs';
import { QueueRow } from './QueueRow';
import { usePlayerStore } from './playerStore';
import { SongCover } from './SongCover';
import { SongFacts } from './SongFacts';
import { useQueuePanel } from './useQueuePanel';

/**
 * Current song plus "Next up". Mobile: bottom sheet. Desktop: right-hand panel.
 * Only songs after the current one can be reordered or removed, and none while in a room.
 */
export function QueuePanel() {
  const [open, setQueueOpen] = useQueuePanel();
  const queue = usePlayerStore((s) => s.queue);
  const index = usePlayerStore((s) => s.index);
  const source = usePlayerStore((s) => s.source);
  const inRoom = usePlayerStore((s) => s.roomId !== null);
  const { moveInQueue, removeFromQueue, clearQueue } = usePlayerStore.getState();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Row ids encode the absolute queue position, so duplicates of the same song stay distinct.
  const upcoming = useMemo(
    () =>
      queue
        .slice(index + 1)
        .map((song, k) => ({ id: `${index + 1 + k}:${song.id}`, song, at: index + 1 + k })),
    [queue, index],
  );

  if (!open) return null;

  const current = queue[index];
  const podcast = current?.podcast;

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = upcoming.find((r) => r.id === e.active.id)?.at;
    const to = upcoming.find((r) => r.id === e.over?.id)?.at;
    if (from !== undefined && to !== undefined) moveInQueue(from, to);
  };

  const heading = 'flex items-baseline justify-between pt-4.5 pb-1.5 font-medium text-muted';

  return (
    <>
      {/* Mobile: dim the page behind the sheet; tapping it closes the queue. */}
      <div
        className="fixed inset-0 z-40 bg-black/50 md:hidden"
        aria-hidden
        onClick={() => setQueueOpen(false)}
      />
      <aside
        aria-label="Queue"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[78dvh] animate-sheet flex-col rounded-t-2xl border border-b-0 border-border bg-surface pb-[env(safe-area-inset-bottom)] md:static md:h-auto md:w-67 md:shrink-0 md:animate-none md:rounded-none md:border-y-0 md:border-r-0 md:bg-bg md:pb-0"
      >
        <div className="flex items-center justify-between pt-3 pr-2 pb-1.5 pl-4">
          <h2 className="min-w-0 truncate text-base">
            {inRoom ? (source?.name ?? 'Room') : 'Queue'}
          </h2>
          <IconButton
            label="Close queue"
            icon={<X className="size-4.5" />}
            onClick={() => setQueueOpen(false)}
          />
        </div>
        <div className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto px-4 pb-4">
          {current && (
            <section aria-label="Now playing" className="flex items-center gap-3 py-2">
              <SongCover song={current} className="size-11.5" />
              <div className="min-w-0">
                <p className="truncate font-medium text-accent">{current.title}</p>
                <p className="truncate text-xs text-muted">
                  {podcast ? episodeLine(current) : current.artist}
                  {source && !inRoom && !podcast ? ` · ${source.name}` : ''}
                </p>
              </div>
            </section>
          )}

          <section aria-label="Next up">
            <div className={heading}>
              <h3 className="font-medium tracking-normal">
                {podcast?.kind === 'series' ? 'Next parts' : 'Next up'}
              </h3>
              {upcoming.length > 0 && !inRoom && !podcast && (
                <button type="button" className={textLinkClass} onClick={clearQueue}>
                  Clear
                </button>
              )}
            </div>
            {upcoming.length === 0 ? (
              <p className="py-1 text-muted">
                {podcast
                  ? podcast.kind === 'series'
                    ? 'This is the last part.'
                    : 'Playback stops after this episode.'
                  : current
                    ? 'Nothing queued after this song.'
                    : 'Songs you play line up here.'}
              </p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={upcoming.map((r) => r.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="-mx-2">
                    {upcoming.map((r) => (
                      <QueueRow
                        key={r.id}
                        id={r.id}
                        song={r.song}
                        // The order of a series is its owner's, not the queue's.
                        readOnly={inRoom || !!r.song.podcast}
                        onRemove={() => removeFromQueue(r.at)}
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}
          </section>

          {current && (
            <section aria-label={podcast ? 'This episode' : 'This song'}>
              <h3 className={`${heading} tracking-normal`}>
                {podcast ? 'This episode' : 'This song'}
              </h3>
              <SongFacts song={current} />
            </section>
          )}
        </div>
      </aside>
    </>
  );
}
