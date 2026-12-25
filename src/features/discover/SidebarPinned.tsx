import { PinOff } from 'lucide-react';
import { IconButton } from '@/components/IconButton';
import { SidebarHeading } from '@/components/layout/SidebarHeading';
import { SidebarLink } from '@/components/layout/SidebarLink';
import { usePinnedPlaylists } from './usePinnedPlaylists';

/** Friends' playlists the user pinned, above their own in the desktop sidebar. Hidden when empty. */
export function SidebarPinned() {
  const { pinned, togglePin } = usePinnedPlaylists();
  if (pinned.length === 0) return null;

  return (
    <section aria-labelledby="sidebar-pinned">
      <SidebarHeading id="sidebar-pinned">Pinned</SidebarHeading>
      <ul>
        {pinned.map(({ playlist, songs }) => (
          <li key={playlist.id}>
            <SidebarLink
              to={`/discover/playlist/${playlist.id}`}
              title={`${playlist.name}, shared by ${playlist.ownerName}`}
              count={songs.length}
              action={
                <IconButton
                  label={`Unpin ${playlist.name}`}
                  icon={<PinOff className="size-4" />}
                  size="sm"
                  className="size-7!"
                  onClick={() => togglePin(playlist)}
                />
              }
            >
              {playlist.name}
            </SidebarLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
