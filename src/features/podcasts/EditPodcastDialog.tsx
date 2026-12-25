import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Podcast as PodcastIcon } from 'lucide-react';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { inputClass, labelClass, textLinkClass } from '@/components/fieldStyles';
import { Modal } from '@/components/Modal';
import { SwitchField } from '@/components/SwitchField';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { uploadToCloudinary } from '@/features/upload/cloudinaryUpload';
import type { Podcast } from '@/types/podcast';
import { MAX_DESCRIPTION, MAX_TITLE } from './podcastData';
import { useUpdatePodcast } from './usePodcastActions';

interface EditPodcastDialogProps {
  podcast: Podcast;
  onClose: () => void;
}

/** Title, description, cover and sharing. */
export function EditPodcastDialog({ podcast, onClose }: EditPodcastDialogProps) {
  const { user } = useAuth();
  const update = useUpdatePodcast();
  const [title, setTitle] = useState(podcast.title);
  const [description, setDescription] = useState(podcast.description ?? '');
  const [isPublic, setIsPublic] = useState(podcast.isPublic);
  const [cover, setCover] = useState<{ file: File; url: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => void (cover && URL.revokeObjectURL(cover.url)), [cover]);

  const pickCover = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file for the cover.');
      return;
    }
    setError(null);
    setCover({ file, url: URL.createObjectURL(file) });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      const uploaded =
        cover &&
        (await uploadToCloudinary(cover.file, {
          resourceType: 'image',
          folder: `strum/covers/${user.uid}`,
          filename: 'cover',
          tags: ['strum', 'podcast', user.uid],
          context: { title },
        }));
      const single = podcast.kind === 'single';
      await update(podcast, {
        title: title.trim(),
        description: description.trim() || null,
        isPublic,
        ...(uploaded && { coverPublicId: uploaded.public_id, coverUrl: uploaded.secure_url }),
        // A single episode is called what its podcast is called.
        ...(single && { episodes: podcast.episodes.map((x) => ({ ...x, title: title.trim() })) }),
      });
      toast.success('Podcast updated');
      onClose();
    } catch {
      setError("Couldn't save changes. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={saving ? () => undefined : onClose}
      title="Edit details"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="edit-podcast-form" disabled={saving || !title.trim()}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id="edit-podcast-form" onSubmit={save} className="space-y-3">
        <div className="flex items-center gap-3.5">
          <Cover
            src={cover?.url ?? podcast.coverUrl}
            seed={podcast.id}
            icon={PodcastIcon}
            className="size-18"
          />
          <div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={textLinkClass}
            >
              {podcast.coverUrl || cover ? 'Replace cover' : 'Add a cover'}
            </button>
            <p className="text-xs text-muted">JPG, PNG or WebP</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="Cover image"
              onChange={(e) => pickCover(e.target.files?.[0])}
            />
          </div>
        </div>
        <label className="block">
          <span className={labelClass}>Title</span>
          <input
            className={inputClass}
            value={title}
            maxLength={MAX_TITLE}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Description (optional)</span>
          <textarea
            className={`${inputClass} h-auto resize-none py-2`}
            rows={4}
            value={description}
            maxLength={MAX_DESCRIPTION}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <SwitchField
          label="Share with friends"
          description={isPublic ? 'Friends can find it in Discover' : 'Only you can see it'}
          checked={isPublic}
          onChange={setIsPublic}
        />
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
