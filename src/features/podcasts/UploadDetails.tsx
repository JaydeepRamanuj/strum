import { Plus } from 'lucide-react';
import { useRef } from 'react';
import { Cover } from '@/components/Cover';
import { inputClass, labelClass, textLinkClass } from '@/components/fieldStyles';
import { toast } from '@/components/toastStore';
import { MAX_DESCRIPTION, MAX_TITLE } from './podcastData';
import { isBusy, usePodcastUpload } from './podcastUpload';

/** Cover, title and description of a new podcast. */
export function UploadDetails() {
  const kind = usePodcastUpload((s) => s.kind);
  const title = usePodcastUpload((s) => s.title);
  const description = usePodcastUpload((s) => s.description);
  const cover = usePodcastUpload((s) => s.coverPreviewUrl);
  const busy = usePodcastUpload(isBusy);
  const { setDetails, setCover } = usePodcastUpload.getState();
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.type.startsWith('image/')) setCover(file);
    else toast.error('Choose an image file for the cover.');
  };

  return (
    <div className="grid gap-3.5">
      <div className="flex items-center gap-3.5">
        {cover ? (
          <Cover src={cover} className="size-23" />
        ) : (
          <button
            type="button"
            disabled={busy}
            aria-label="Choose a cover"
            onClick={() => fileRef.current?.click()}
            className="grid size-23 shrink-0 place-items-center rounded-[10px] border-[1.5px] border-dashed border-muted/60 text-muted hover:text-fg"
          >
            <Plus className="size-5.5" aria-hidden />
          </button>
        )}
        <div>
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className={textLinkClass}
          >
            {cover ? 'Change cover' : 'Add a cover'}
          </button>
          <p className="text-xs text-muted">Square JPG or PNG (optional)</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Cover image"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>
      <label className="block">
        <span className={labelClass}>Title</span>
        <input
          className={inputClass}
          value={title}
          maxLength={MAX_TITLE}
          disabled={busy}
          placeholder={kind === 'series' ? 'System Design on the Go' : 'Talking in Meetings'}
          onChange={(e) => setDetails({ title: e.target.value })}
        />
      </label>
      <label className="block">
        <span className={labelClass}>Description (optional)</span>
        <textarea
          className={`${inputClass} h-auto resize-none py-2`}
          rows={3}
          value={description}
          maxLength={MAX_DESCRIPTION}
          disabled={busy}
          placeholder="What will someone learn?"
          onChange={(e) => setDetails({ description: e.target.value })}
        />
      </label>
    </div>
  );
}
