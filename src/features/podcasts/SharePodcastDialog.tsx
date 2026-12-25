import { useState } from 'react';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import type { Podcast } from '@/types/podcast';
import { report, useUpdatePodcast } from './usePodcastActions';

interface SharePodcastDialogProps {
  podcast: Podcast;
  onClose: () => void;
}

export function SharePodcastDialog({ podcast, onClose }: SharePodcastDialogProps) {
  const update = useUpdatePodcast();
  const [busy, setBusy] = useState(false);
  const parts = podcast.episodes.length;

  const share = async () => {
    setBusy(true);
    await report(
      update(podcast, { isPublic: true }),
      `“${podcast.title}” is shared. Friends can find it in Discover.`,
      "Couldn't share it. Check your connection and try again.",
    );
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Share “${podcast.title}”?`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void share()} disabled={busy}>
            Share with friends
          </Button>
        </>
      }
    >
      <p className="text-muted">
        Everyone on Strum can find it in Discover and listen. They see your name, not your email.
        {podcast.kind === 'series' &&
          ` ${parts === 1 ? 'Its part is' : `All ${parts} parts are`} shared, and so are parts you add later.`}
      </p>
    </Modal>
  );
}
