import clsx from 'clsx';
import { Pin } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { IconButton } from '@/components/IconButton';
import { PlaylistCover } from '@/features/playlists/PlaylistCover';
import type { DiscoverPlaylist } from './publicPlaylists';

interface DiscoverPlaylistCardProps {
  item: DiscoverPlaylist;
  /** Shown as "You", without a pin button: your own playlists are already in the sidebar. */
  mine: boolean;
  pinned: boolean;
  onTogglePin: () => void;
}

/** Grid card for a shared playlist, with a pin button in the corner. */
export function DiscoverPlaylistCard({
  item: { playlist, songs },
  mine,
  pinned,
  onTogglePin,
}: DiscoverPlaylistCardProps) {
  return (
    <div className="relative">
      <NavLink
        to={`/discover/playlist/${playlist.id}`}
        className="block rounded-xl p-2 transition-colors hover:bg-surface-2"
      >
        <PlaylistCover
          coverUrl={playlist.coverUrl}
          songs={songs}
          seed={playlist.id}
          className="w-full"
        />
        <p className="mt-2 truncate text-sm font-medium">{playlist.name}</p>
        <p className="truncate text-xs text-muted">
          {mine ? 'You' : playlist.ownerName} · {songs.length}{' '}
          {songs.length === 1 ? 'song' : 'songs'}
        </p>
      </NavLink>
      {!mine && (
        <IconButton
          label={`${pinned ? 'Unpin' : 'Pin'} ${playlist.name}`}
          // Filled while pinned. The colour is on the icon: the button sets its own muted colour.
          icon={
            <Pin className={clsx('size-5', pinned ? 'fill-current text-accent' : 'text-white')} />
          }
          className="absolute top-3 right-3 bg-black/50 hover:bg-black/70"
          onClick={onTogglePin}
        />
      )}
    </div>
  );
}
