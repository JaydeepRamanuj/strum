import clsx from 'clsx';
import { ListMusic, PinOff } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { IconButton } from '@/components/IconButton';
import { usePinnedPlaylists } from './usePinnedPlaylists';

/** Friends' playlists the user pinned, above their own in the desktop sidebar. Hidden when empty. */
export function SidebarPinned() {
  const { pinned, togglePin } = usePinnedPlaylists();
  if (pinned.length === 0) return null;

  return (
    <section
      aria-labelledby="sidebar-pinned"
      className="mt-4 flex max-h-[30%] shrink-0 flex-col border-t border-border pt-4"
    >
      <h2
        id="sidebar-pinned"
        className="px-3 pb-2 text-xs font-semibold tracking-wider text-muted uppercase"
      >
        Pinned
      </h2>
      <ul className="min-h-0 space-y-0.5 overflow-y-auto">
        {pinned.map(({ playlist }) => (
          <li key={playlist.id} className="flex items-center gap-1 pr-1">
            <NavLink
              to={`/discover/playlist/${playlist.id}`}
              title={`${playlist.name}, shared by ${playlist.ownerName}`}
              className={({ isActive }) =>
                clsx(
                  'flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
                  isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg',
                )
              }
            >
              <ListMusic className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{playlist.name}</span>
            </NavLink>
            <IconButton
              label={`Unpin ${playlist.name}`}
              icon={<PinOff className="size-4" />}
              size="sm"
              className="size-7"
              onClick={() => togglePin(playlist)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
