import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { inputClass, labelClass } from '@/components/fieldStyles';
import { Modal } from '@/components/Modal';
import { toast } from '@/components/toastStore';
import type { Episode, Podcast } from '@/types/podcast';
import { MAX_EPISODE_DESCRIPTION, MAX_EPISODE_TITLE } from './podcastData';
import { useUpdatePodcast } from './usePodcastActions';

interface EditEpisodeDialogProps {
  podcast: Podcast;
  episode: Episode;
  onClose: () => void;
}

/** Title and description of one part. */
export function EditEpisodeDialog({ podcast, episode, onClose }: EditEpisodeDialogProps) {
  const update = useUpdatePodcast();
  const [title, setTitle] = useState(episode.title);
  const [description, setDescription] = useState(episode.description ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(false);
    const next = { ...episode, title: title.trim(), description: description.trim() || null };
    try {
      await update(podcast, {
        episodes: podcast.episodes.map((x) => (x.id === episode.id ? next : x)),
      });
      toast.success('Part updated');
      onClose();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={saving ? () => undefined : onClose}
      title="Edit part"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="edit-episode-form" disabled={saving || !title.trim()}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id="edit-episode-form" onSubmit={save} className="space-y-3">
        <label className="block">
          <span className={labelClass}>Title</span>
          <input
            className={inputClass}
            value={title}
            maxLength={MAX_EPISODE_TITLE}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="block">
          <span className={labelClass}>What it covers (optional)</span>
          <textarea
            className={`${inputClass} h-auto resize-none py-2`}
            rows={3}
            value={description}
            maxLength={MAX_EPISODE_DESCRIPTION}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-danger">
            Couldn't save changes. Try again.
          </p>
        )}
      </form>
    </Modal>
  );
}
