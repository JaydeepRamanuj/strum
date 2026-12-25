import { Globe } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cardButtonClass } from '@/components/cardGrid';
import { PlaylistActionsMenu } from './PlaylistActionsMenu';
import { PlaylistCover } from './PlaylistCover';
import type { Playlist } from '@/types/playlist';
import type { Song } from '@/types/song';

interface PlaylistCardProps {
  playlist: Playlist;
  /** The playlist's songs that are still in the library, in playlist order. */
  songs: Song[];
}

/** Grid card linking to a playlist, with its actions menu in the corner. */
export function PlaylistCard({ playlist, songs }: PlaylistCardProps) {
  const count = songs.length;
  return (
    <div className="group/card relative">
      <NavLink to={`/playlist/${playlist.id}`} className="block">
        <PlaylistCover
          coverUrl={playlist.coverUrl}
          songs={songs}
          seed={playlist.id}
          className="w-full"
        />
        <p className="mt-2 truncate font-medium underline-offset-3 group-hover/card:underline">
          {playlist.name}
        </p>
        <p className="flex items-center gap-1 truncate text-xs text-muted">
          {playlist.isPublic && (
            <Globe className="size-3 shrink-0" aria-label="Public playlist" role="img" />
          )}
          {count} {count === 1 ? 'song' : 'songs'}
        </p>
      </NavLink>
      <PlaylistActionsMenu playlist={playlist} triggerClassName={cardButtonClass} />
    </div>
  );
}
