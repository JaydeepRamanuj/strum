import { Music, Podcast } from 'lucide-react';
import { Cover } from '@/components/Cover';
import type { Song } from '@/types/song';

interface SongCoverProps {
  song: Song | null;
  className?: string;
  rounded?: 'none' | 'sm' | 'md';
}

/** The cover of whatever is in the queue. Without a picture, all parts of a series look the same. */
export function SongCover({ song, ...props }: SongCoverProps) {
  return (
    <Cover
      src={song?.coverUrl}
      seed={song?.podcast?.id ?? song?.id}
      icon={song?.podcast ? Podcast : Music}
      {...props}
    />
  );
}
