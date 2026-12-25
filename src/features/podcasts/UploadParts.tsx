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
import clsx from 'clsx';
import { CircleAlert, FolderOpen, Upload } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { Button } from '@/components/Button';
import { getEnv } from '@/config/env';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import { isBusy, usePodcastUpload } from './podcastUpload';
import { UploadPartRow } from './UploadPartRow';

interface UploadPartsProps {
  series: boolean;
  /** Parts the series already has. */
  before: number;
}

/** A 128 kbps MP3 takes a little under 1 MB a minute. */
const minutesIn = (mb: number) => Math.floor((mb * 1024 * 1024) / 16_000 / 60 / 10) * 10;

/** The audio: where files are dropped, and the list of them. */
export function UploadParts({ series, before }: UploadPartsProps) {
  const files = usePodcastUpload((s) => s.files);
  const busy = usePodcastUpload(isBusy);
  const { addFiles, moveFile } = usePodcastUpload.getState();
  const online = useOnlineStatus();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const maxMb = getEnv().maxUploadMb;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const add = (list: FileList | null) => {
    if (online && !busy && list && list.length > 0) void addFiles(Array.from(list), maxMb);
  };
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    add(e.dataTransfer.files);
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const at = (id: unknown) => files.findIndex((f) => f.key === id);
    moveFile(at(active.id), at(over.id));
  };

  return (
    <div className="grid gap-3">
      {(series || files.length === 0) && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={clsx(
            'flex flex-wrap items-center gap-3.5 rounded-xl border-[1.5px] border-dashed px-4.5 py-5',
            dragging ? 'border-accent bg-tint' : 'border-muted/60',
          )}
        >
          <Upload className="size-6 shrink-0 text-accent" aria-hidden />
          <div className="min-w-0 flex-[1_1_12.5rem]">
            <p className="font-medium">
              {series ? 'Drop the parts here' : 'Drop the episode here'}
            </p>
            <p className="text-xs text-muted">
              MP3 is best: {maxMb} MB holds about {minutesIn(maxMb)} minutes. Up to {maxMb} MB each
            </p>
          </div>
          <Button
            variant={files.length > 0 ? 'secondary' : 'primary'}
            disabled={!online || busy}
            onClick={() => inputRef.current?.click()}
          >
            <FolderOpen aria-hidden />
            {series ? 'Choose files' : 'Choose file'}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="audio/*"
            multiple={series}
            className="hidden"
            aria-label="Audio files"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      )}
      {!online && <p className="text-muted">You're offline. Connect to the internet to upload.</p>}
      {!series && files.length > 1 && (
        <p role="alert" className="flex items-start gap-1.5 text-xs text-danger">
          <CircleAlert className="size-4 shrink-0" aria-hidden />A single episode is one file.
          Remove the others, or choose Series.
        </p>
      )}
      {series && files.length > 1 && !busy && (
        <p className="text-muted">Ordered by the numbers in the file names. Drag to change it.</p>
      )}
      {files.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={files.map((f) => f.key)} strategy={verticalListSortingStrategy}>
            <ol className="border-t border-border">
              {files.map((item, i) => (
                <UploadPartRow
                  key={item.key}
                  item={item}
                  part={series ? before + i + 1 : null}
                  busy={busy}
                  sortable={series && files.length > 1 && !busy}
                  maxMb={maxMb}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
