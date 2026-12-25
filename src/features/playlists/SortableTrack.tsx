import { useSortable } from '@dnd-kit/sortable';
import { GripVertical } from 'lucide-react';
import { SongRow, type SongRowProps } from '@/features/library/SongRow';

type TrackProps = Omit<SongRowProps, 'dragHandle' | 'rowRef' | 'rowStyle'> & {
  /** Only the custom order can be dragged; other sorts are view-only. */
  sortable: boolean;
};

/** One playlist track that can be dragged to reorder (drag handle on the left). */
export function SortableTrack({ sortable, ...rowProps }: TrackProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: rowProps.song.id,
    disabled: !sortable,
  });

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
    ...(isDragging && {
      zIndex: 10,
      background: 'var(--p-surface)',
      boxShadow: 'var(--shadow-pop)',
    }),
  };

  const handle = sortable ? (
    <button
      type="button"
      aria-label={`Drag ${rowProps.song.title} to reorder`}
      className="grid h-10 w-6.5 cursor-grab touch-none place-items-center rounded-md text-muted hover:text-fg"
      {...attributes}
      {...listeners}
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  ) : null;

  return <SongRow {...rowProps} rowRef={setNodeRef} rowStyle={style} dragHandle={handle} />;
}
