import clsx from 'clsx';
import { FolderOpen, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { inputClass } from '@/components/fieldStyles';
import { PageHeader } from '@/components/PageHeader';
import { ProgressBar } from '@/components/ProgressBar';
import { getEnv } from '@/config/env';
import { useAuth } from '@/features/auth/useAuth';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import { useSongs } from '@/features/library/useSongs';
import { AUDIO_EXTENSIONS } from './validateFile';
import { UploadKind } from './UploadKind';
import { UploadReviewRow } from './UploadReviewRow';
import { useUploadStore, type UploadEdit } from './uploadStore';

export function UploadPage() {
  const { user } = useAuth();
  const items = useUploadStore((s) => s.items);
  const addFiles = useUploadStore((s) => s.addFiles);
  const updateItem = useUploadStore((s) => s.updateItem);
  const applyToPending = useUploadStore((s) => s.applyToPending);
  const removeItem = useUploadStore((s) => s.removeItem);
  const startAll = useUploadStore((s) => s.startAll);
  const retry = useUploadStore((s) => s.retry);
  const clearFinished = useUploadStore((s) => s.clearFinished);

  const online = useOnlineStatus();
  const { songs: library } = useSongs();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [sharedArtist, setSharedArtist] = useState('');
  const [sharedAlbum, setSharedAlbum] = useState('');

  const pending = items.filter((i) => i.status === 'pending' && !i.reading).length;
  const done = items.filter((i) => i.status === 'done').length;
  const uploading = items.some((i) => i.status === 'uploading' || i.status === 'saving');
  const overall = items.length
    ? Math.round(items.reduce((sum, i) => sum + i.progress, 0) / items.length)
    : 0;

  // Leaving mid-upload would cancel it, so ask first.
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [uploading]);

  const maxMb = getEnv().maxUploadMb;

  const onFiles = (files: FileList | null) => {
    if (!online || !files || files.length === 0) return;
    void addFiles(Array.from(files), maxMb);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    onFiles(e.dataTransfer.files);
  };

  const applyShared = () => {
    const edit: Pick<UploadEdit, 'artist' | 'album'> = {};
    if (sharedArtist.trim()) edit.artist = sharedArtist.trim();
    if (sharedAlbum.trim()) edit.album = sharedAlbum.trim();
    if (Object.keys(edit).length > 0) applyToPending(edit);
  };

  return (
    <div className="pb-7">
      <BackLink to="/library">Library</BackLink>
      <PageHeader
        title="Upload"
        subtitle="Songs go to your library. Only you can see them until you make them public."
      />
      <UploadKind value="songs" />

      <div className="px-4 pb-4.5 md:px-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={clsx(
            'flex flex-wrap items-center gap-3.5 rounded-xl border-[1.5px] border-dashed px-4.5 py-5 md:px-6 md:py-7',
            dragging ? 'border-accent bg-tint' : 'border-muted/60',
          )}
        >
          <Upload className="size-6 shrink-0 text-accent" aria-hidden />
          <div className="min-w-0 flex-[1_1_12.5rem]">
            <p className="font-medium">Drop audio files here</p>
            <p className="text-xs text-muted">
              {AUDIO_EXTENSIONS.join(', ')}. Up to {maxMb} MB each
            </p>
          </div>
          <Button
            variant={items.length > 0 ? 'secondary' : 'primary'}
            onClick={() => inputRef.current?.click()}
            disabled={!online}
          >
            <FolderOpen aria-hidden />
            Choose files
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              onFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
        {!online && (
          <p className="mt-3 text-muted">You're offline. Connect to the internet to upload.</p>
        )}
      </div>

      {items.length > 0 && (
        <section aria-label="Songs to upload">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3.5 md:px-6">
            <div className="min-w-0 flex-1">
              <p className="text-muted">
                {items.length} {items.length === 1 ? 'song' : 'songs'}
                {done > 0 && `, ${done} added`}
              </p>
              {uploading && <ProgressBar label="Overall upload progress" value={overall} />}
            </div>
            <div className="flex gap-2">
              {done > 0 && (
                <Button variant="ghost" size="sm" onClick={clearFinished}>
                  Clear finished
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => user && startAll(user.uid)}
                disabled={pending === 0 || !user || !online}
              >
                {pending === 0 ? 'Upload' : `Upload ${pending} ${pending === 1 ? 'song' : 'songs'}`}
              </Button>
            </div>
          </div>

          {pending > 1 && (
            <div className="flex flex-wrap items-center gap-2 px-4 pb-3.5 md:px-6">
              <span className="w-full text-muted md:w-auto">Apply to all</span>
              <input
                aria-label="Shared artist"
                placeholder="Artist"
                className={`${inputClass} w-auto! flex-[1_1_7rem] md:max-w-50`}
                value={sharedArtist}
                onChange={(e) => setSharedArtist(e.target.value)}
              />
              <input
                aria-label="Shared album"
                placeholder="Album"
                className={`${inputClass} w-auto! flex-[1_1_7rem] md:max-w-50`}
                value={sharedAlbum}
                onChange={(e) => setSharedAlbum(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={applyShared}
                disabled={!sharedArtist.trim() && !sharedAlbum.trim()}
              >
                Apply
              </Button>
            </div>
          )}

          <ul className="border-t border-border">
            {items.map((item) => (
              <UploadReviewRow
                key={item.id}
                item={item}
                library={library}
                onEdit={updateItem}
                onRemove={removeItem}
                onRetry={retry}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
