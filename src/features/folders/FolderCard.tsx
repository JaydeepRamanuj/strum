import { Folder as FolderIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cardButtonClass } from '@/components/cardGrid';
import type { Folder } from '@/types/folder';
import { FolderActionsMenu } from './FolderActionsMenu';

interface FolderCardProps {
  folder: Folder;
  playlistCount: number;
  folderCount: number;
}

/** Grid card linking to a folder, with its actions menu in the corner. */
export function FolderCard({ folder, playlistCount, folderCount }: FolderCardProps) {
  const parts = [
    `${playlistCount} ${playlistCount === 1 ? 'playlist' : 'playlists'}`,
    folderCount > 0 ? `${folderCount} ${folderCount === 1 ? 'folder' : 'folders'}` : null,
  ].filter(Boolean);

  return (
    <div className="group/card relative">
      <NavLink to={`/folder/${folder.id}`} className="block">
        <div className="grid aspect-square w-full place-items-center rounded-[10px] border border-border bg-surface text-accent">
          <FolderIcon className="size-7.5" aria-hidden />
        </div>
        <p className="mt-2 truncate font-medium underline-offset-3 group-hover/card:underline">
          {folder.name}
        </p>
        <p className="truncate text-xs text-muted">{parts.join(', ')}</p>
      </NavLink>
      <FolderActionsMenu folder={folder} triggerClassName={cardButtonClass} />
    </div>
  );
}
