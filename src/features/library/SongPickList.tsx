import { Checkbox } from '@/components/Checkbox';
import { Cover } from '@/components/Cover';
import type { Song } from '@/types/song';

interface SongPickListProps {
  songs: Song[];
  picked: ReadonlySet<string>;
  onToggle: (id: string) => void;
  /** No more can be picked; picked ones can still be let go. */
  full?: boolean;
  /** Says which songs are private, where picking one makes it public. */
  markPrivate?: boolean;
}

/** Songs to tick, in a dialog. */
export function SongPickList({
  songs,
  picked,
  onToggle,
  full = false,
  markPrivate = false,
}: SongPickListProps) {
  return (
    <ul className="-mx-2.5 max-h-[48dvh] overflow-y-auto">
      {songs.map((song) => {
        const checked = picked.has(song.id);
        return (
          <li key={song.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={checked}
              disabled={full && !checked}
              onClick={() => onToggle(song.id)}
              className="flex min-h-12.5 w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left -outline-offset-2 hover:bg-hover disabled:pointer-events-none disabled:opacity-60"
            >
              <Checkbox checked={checked} />
              <Cover src={song.coverUrl} seed={song.id} className="size-9.5" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{song.title}</span>
                <span className="block truncate text-xs text-muted">
                  {song.artist}
                  {markPrivate && !song.isPublic && !song.owner && ', private'}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
