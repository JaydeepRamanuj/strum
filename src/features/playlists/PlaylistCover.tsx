import clsx from 'clsx';
import { ListMusic } from 'lucide-react';
import { Cover } from '@/components/Cover';
import type { Song } from '@/types/song';

interface PlaylistCoverProps {
  /** Custom cover; when absent, a 2×2 mosaic of the first four songs' covers, or one song's. */
  coverUrl: string | null;
  /** The first songs of the playlist (up to four are used). */
  songs: Song[];
  seed: string;
  className?: string;
}

/** Square playlist artwork. */
export function PlaylistCover({ coverUrl, songs, seed, className }: PlaylistCoverProps) {
  const frame = clsx(
    'aspect-square shrink-0 overflow-hidden rounded-[max(5px,min(6%,0.75rem))]',
    className,
  );
  if (coverUrl) {
    return <Cover src={coverUrl} seed={seed} rounded="none" className={frame} />;
  }
  if (songs.length === 0) {
    return (
      <div className={clsx(frame, 'grid place-items-center border border-border bg-surface')}>
        <ListMusic className="aspect-square h-auto w-1/4 max-w-6 min-w-4 text-muted" aria-hidden />
      </div>
    );
  }
  if (songs.length < 4) {
    return <Cover src={songs[0].coverUrl} seed={songs[0].id} rounded="none" className={frame} />;
  }
  return (
    <div className={clsx(frame, 'grid grid-cols-2')}>
      {songs.slice(0, 4).map((song) => (
        <Cover key={song.id} src={song.coverUrl} seed={song.id} rounded="none" className="w-full" />
      ))}
    </div>
  );
}
