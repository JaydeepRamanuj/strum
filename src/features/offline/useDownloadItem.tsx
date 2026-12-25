import { CircleX, Download } from 'lucide-react';
import type { MenuItem } from '@/components/Menu';
import type { Song } from '@/types/song';
import { useDownloadsStore } from './downloadsStore';

/** The menu item that downloads a song or an episode, or removes the download. */
export function useDownloadItem(id: string, getSong: () => Song): MenuItem {
  const downloaded = useDownloadsStore((s) => Boolean(s.entries[id]));
  const downloading = useDownloadsStore((s) => s.progress[id] !== undefined);
  if (downloaded) {
    return {
      label: 'Remove download',
      icon: <CircleX />,
      onSelect: () => void useDownloadsStore.getState().remove([id]),
    };
  }
  return {
    label: downloading ? 'Downloading…' : 'Download',
    icon: <Download />,
    disabled: downloading,
    onSelect: () => void useDownloadsStore.getState().download([getSong()]),
  };
}
