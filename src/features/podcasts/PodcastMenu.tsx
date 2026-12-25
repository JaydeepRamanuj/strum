import {
  Check,
  CircleX,
  Download,
  EllipsisVertical,
  Globe,
  GripVertical,
  Lock,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { IconButton } from '@/components/IconButton';
import { Menu, type MenuItem } from '@/components/Menu';
import { MenuHeader } from '@/components/MenuHeader';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { usePlayerStore } from '@/features/player/playerStore';
import type { Podcast, PodcastProgress } from '@/types/podcast';
import { episodeSongs } from './episodeSongs';
import { loadedEpisodeId } from './playPodcast';
import { PodcastCover } from './PodcastCover';
import { markEpisodes, startOver } from './podcastStore';
import { isFinished, isStarted, podcastSize } from './progress';
import { usePodcastDownloads } from './usePodcastDownloads';
import { report, useUpdatePodcast } from './usePodcastActions';

interface PodcastMenuProps {
  podcast: Podcast;
  progress: PodcastProgress | undefined;
  onEdit: () => void;
  onReorder: () => void;
  onShare: () => void;
  onDelete: () => void;
}

const OFFLINE = "Couldn't save that. Check your connection and try again.";

/** Everything else that can be done with a podcast. Friends' podcasts have progress and downloads. */
export function PodcastMenu({
  podcast,
  progress,
  onEdit,
  onReorder,
  onShare,
  onDelete,
}: PodcastMenuProps) {
  const update = useUpdatePodcast();
  const mine = !podcast.owner;
  const parts = podcast.episodes.length;
  const { saved, downloading } = usePodcastDownloads(podcast);

  const restart = () => {
    const player = usePlayerStore.getState();
    // Otherwise the player would save its place in this episode again.
    if (podcast.episodes.some((e) => e.id === loadedEpisodeId(player))) {
      player.seek(0);
      player.pause();
    }
    void report(startOver(podcast.id), 'Your progress is cleared', OFFLINE);
  };

  const owner: MenuItem[] = [
    { label: 'Edit details', icon: <Pencil />, onSelect: onEdit },
    ...(parts > 1 ? [{ label: 'Reorder parts', icon: <GripVertical />, onSelect: onReorder }] : []),
    podcast.isPublic
      ? {
          label: 'Make private',
          icon: <Lock />,
          onSelect: () =>
            void report(
              update(podcast, { isPublic: false }),
              `“${podcast.title}” is private again`,
              OFFLINE,
            ),
        }
      : { label: 'Share with friends', icon: <Globe />, onSelect: onShare },
  ];
  const downloads: MenuItem[] = [
    ...(saved < parts
      ? [
          {
            label: downloading ? 'Downloading…' : parts > 1 ? 'Download all parts' : 'Download',
            icon: <Download />,
            disabled: downloading,
            onSelect: () => void useDownloadsStore.getState().download(episodeSongs(podcast)),
          },
        ]
      : []),
    ...(saved > 0 && !downloading
      ? [
          {
            label: parts > 1 ? 'Remove downloads' : 'Remove download',
            icon: <CircleX />,
            onSelect: () =>
              void useDownloadsStore.getState().remove(podcast.episodes.map((e) => e.id)),
          },
        ]
      : []),
  ];
  const items: MenuItem[] = [
    ...(mine ? owner : []),
    {
      label: 'Start over',
      icon: <RotateCcw />,
      separated: mine,
      disabled: !isStarted(podcast, progress),
      onSelect: restart,
    },
    {
      label: parts > 1 ? 'Mark all as finished' : 'Mark as finished',
      icon: <Check />,
      disabled: isFinished(podcast, progress),
      onSelect: () =>
        void report(
          markEpisodes(
            podcast.id,
            podcast.episodes.map((e) => e.id),
            true,
          ),
          'Marked as finished',
          OFFLINE,
        ),
    },
    ...downloads,
    ...(mine ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: onDelete }] : []),
  ];

  return (
    <Menu
      items={items}
      header={
        <MenuHeader
          image={<PodcastCover podcast={podcast} small className="w-9.5" />}
          title={podcast.title}
          subtitle={podcastSize(podcast)}
        />
      }
      trigger={({ open, toggle }) => (
        <IconButton
          label="More options"
          aria-haspopup="menu"
          aria-expanded={open}
          className="border border-border text-fg!"
          icon={<EllipsisVertical className="size-4.5" />}
          onClick={toggle}
        />
      )}
    />
  );
}
