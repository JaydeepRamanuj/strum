import clsx from 'clsx';
import { Pin } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cardButtonClass } from '@/components/cardGrid';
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
    <div className="group/card relative">
      <NavLink to={`/discover/playlist/${playlist.id}`} className="block">
        <PlaylistCover
          coverUrl={playlist.coverUrl}
          songs={songs}
          seed={playlist.id}
          className="w-full"
        />
        <p className="mt-2 truncate font-medium underline-offset-3 group-hover/card:underline">
          {playlist.name}
        </p>
        <p className="truncate text-xs text-muted">
          {mine ? 'You' : playlist.ownerName}, {songs.length}{' '}
          {songs.length === 1 ? 'song' : 'songs'}
        </p>
      </NavLink>
      {!mine && (
        <IconButton
          label={`${pinned ? 'Unpin' : 'Pin'} ${playlist.name}`}
          // Filled, and always shown, while pinned.
          icon={<Pin className={clsx('size-4', pinned && 'fill-current text-accent')} />}
          size="sm"
          className={clsx(cardButtonClass, pinned && 'opacity-100!')}
          onClick={onTogglePin}
        />
      )}
    </div>
  );
}
