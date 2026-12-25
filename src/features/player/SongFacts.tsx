import type { ReactNode } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { useTrending } from '@/features/stats/useTrending';
import { formatBytes } from '@/lib/formatters';
import type { Song } from '@/types/song';

/** Who a song comes from, how much it is played, and what kind of file it is. */
export function SongFacts({ song }: { song: Song }) {
  const { user } = useAuth();
  const { playsOf } = useTrending();
  const friend = song.owner && song.owner.uid !== user?.uid ? song.owner.name : null;
  const file = [song.format?.toUpperCase(), song.bytes > 0 && formatBytes(song.bytes)];

  const row = (name: string, value: ReactNode) => (
    <div className="flex justify-between gap-4 border-b border-border py-2 last:border-0">
      <dt className="shrink-0 text-muted">{name}</dt>
      <dd className="min-w-0 truncate tabular-nums">{value}</dd>
    </div>
  );

  return (
    <dl className="border-t border-border">
      {song.podcast?.kind === 'series' && row('From', song.podcast.title)}
      {row(friend ? 'Shared by' : 'Uploaded by', friend ?? 'You')}
      {/* Only plays of public songs are counted together (Trending). */}
      {(song.isPublic || friend) && !song.podcast && row('Plays this week', playsOf(song.id))}
      {row('File', file.filter(Boolean).join(', '))}
    </dl>
  );
}
