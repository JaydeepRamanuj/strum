import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { SidebarHeading } from '@/components/layout/SidebarHeading';
import { SidebarLink } from '@/components/layout/SidebarLink';
import { FolderActionsMenu } from '@/features/folders/FolderActionsMenu';
import { buildTree, type FolderNode } from '@/features/folders/folderTree';
import { NewItemMenu } from '@/features/folders/NewItemMenu';
import { useFolders } from '@/features/folders/useFolders';
import { useSongs } from '@/features/library/useSongs';
import type { Playlist } from '@/types/playlist';
import { PlaylistActionsMenu } from './PlaylistActionsMenu';
import { usePlaylists } from './usePlaylists';

const EXPANDED_KEY = 'strum.sidebar.expanded';

function loadExpanded(): Set<string> {
  try {
    const raw = localStorage.getItem(EXPANDED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveExpanded(ids: Set<string>): void {
  try {
    localStorage.setItem(EXPANDED_KEY, JSON.stringify([...ids]));
  } catch {
    // Storage blocked: the tree simply won't remember its state.
  }
}

/** Playlists and folders in the desktop sidebar. Expanded folders are remembered on this device. */
export function SidebarPlaylists() {
  const { folders } = useFolders();
  const { playlists } = usePlaylists();
  const { songs: library } = useSongs();
  const [expanded, setExpanded] = useState<Set<string>>(loadExpanded);
  const tree = useMemo(() => buildTree(folders, playlists), [folders, playlists]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveExpanded(next);
      return next;
    });
  };

  const playlistRow = (playlist: Playlist, depth: number): ReactNode => (
    <li key={`p-${playlist.id}`}>
      <SidebarLink
        to={`/playlist/${playlist.id}`}
        indent={depth}
        count={playlist.songIds.length}
        action={<PlaylistActionsMenu playlist={playlist} triggerClassName="size-7!" />}
      >
        {playlist.name}
      </SidebarLink>
    </li>
  );

  const folderRow = (node: FolderNode, depth: number): ReactNode => {
    const isOpen = expanded.has(node.folder.id);
    return (
      <li key={`f-${node.folder.id}`}>
        <SidebarLink
          to={`/folder/${node.folder.id}`}
          indent={depth}
          lead={
            <button
              type="button"
              aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${node.folder.name}`}
              aria-expanded={isOpen}
              onClick={() => toggle(node.folder.id)}
              className="grid h-8 w-6.5 shrink-0 place-items-center rounded-md hover:text-fg"
            >
              <ChevronRight className={clsx('size-3.5', isOpen && 'rotate-90')} aria-hidden />
            </button>
          }
          action={<FolderActionsMenu folder={node.folder} triggerClassName="size-7!" />}
        >
          {node.folder.name}
        </SidebarLink>
        {isOpen && (
          <ul>
            {node.folders.map((child) => folderRow(child, depth + 1))}
            {node.playlists.map((p) => playlistRow(p, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  const empty = tree.folders.length === 0 && tree.playlists.length === 0;

  return (
    <section aria-labelledby="sidebar-playlists">
      <div className="flex items-center justify-between pr-1">
        <SidebarHeading id="sidebar-playlists">Playlists</SidebarHeading>
        <div className="pt-2.5">
          <NewItemMenu folderId={null} compact />
        </div>
      </div>
      {empty ? (
        <p className="px-2.5 py-1 text-xs text-muted">
          {library.length > 0 ? 'No playlists yet' : 'Upload songs to start a playlist'}
        </p>
      ) : (
        <ul>
          {tree.folders.map((node) => folderRow(node, 0))}
          {tree.playlists.map((p) => playlistRow(p, 0))}
        </ul>
      )}
    </section>
  );
}
