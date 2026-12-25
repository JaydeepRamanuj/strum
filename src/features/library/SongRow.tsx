import clsx from 'clsx';
import {
  CircleX,
  Download,
  EllipsisVertical,
  Globe,
  ListEnd,
  ListMusic,
  ListPlus,
  ListX,
  Lock,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react';
import { use, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Checkbox } from '@/components/Checkbox';
import { Cover } from '@/components/Cover';
import { IconButton } from '@/components/IconButton';
import { Menu, type MenuItem } from '@/components/Menu';
import { MenuHeader } from '@/components/MenuHeader';
import { DownloadMark } from '@/features/offline/DownloadMark';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { PlayingBars } from '@/features/player/PlayingBars';
import { useOnlineStatus } from '@/features/pwa/useOnlineStatus';
import { formatDuration } from '@/lib/formatters';
import type { Song } from '@/types/song';
import { SongListContext } from './songListContext';

/** The name is `You` for the user. */
export interface Byline {
  verb: 'Shared by' | 'Added by';
  name: string;
}

export interface SongRowProps {
  song: Song;
  selectMode: boolean;
  selected: boolean;
  /** This is the song loaded in the player. */
  isCurrent: boolean;
  isPlaying: boolean;
  onToggleSelected: (id: string) => void;
  onPlay: () => void;
  onPlayNext: () => void;
  onAddToQueue: () => void;
  /** Edit and delete are left out for songs the user doesn't own (Discover). */
  onEdit?: (song: Song) => void;
  onDelete?: (song: Song) => void;
  /** Adds "Make public" / "Make private" to the row menu (own songs only). */
  onTogglePublic?: () => void;
  /** Who the song comes from, e.g. shared by Rahul in Discover. */
  byline?: Byline;
  /** Shown at the end of the row instead of the song's length, e.g. "12 plays" (phones too). */
  trailing?: string;
  /** Adds "Add to playlist" to the row menu. */
  onAddToPlaylist?: () => void;
  /** Adds "Remove from playlist" to the row menu (playlist page only). */
  onRemoveFromPlaylist?: () => void;
  /** Shown before the cover, e.g. a drag handle on the playlist page. */
  dragHandle?: ReactNode;
  /** Length of the bar next to `trailing`, 0–1 (Trending). */
  share?: number;
  /** Position in a ranked list (Trending), shown before the cover. */
  rank?: number;
  rowRef?: Ref<HTMLLIElement>;
  rowStyle?: CSSProperties;
}

export function SongRow({
  song,
  selectMode,
  selected,
  isCurrent,
  isPlaying,
  onToggleSelected,
  onPlay,
  onPlayNext,
  onAddToQueue,
  onEdit,
  onDelete,
  onTogglePublic,
  byline,
  trailing,
  share,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  dragHandle,
  rank,
  rowRef,
  rowStyle,
}: SongRowProps) {
  const columns = use(SongListContext);
  const online = useOnlineStatus();
  const from = byline && `${byline.verb} ${byline.name === 'You' ? 'you' : byline.name}`;
  // The globe marks the user's own shared songs; Discover rows are all public, so it's skipped.
  const showPublicMark = song.isPublic && !song.owner;
  const downloaded = useDownloadsStore((s) => Boolean(s.entries[song.id]));
  const downloading = useDownloadsStore((s) => s.progress[song.id] !== undefined);

  const onlyWide = 'hidden shrink-0 truncate pl-3 text-xs text-muted @min-[41rem]/main:block';
  // The album and who it is from move to columns of their own when the page is wide.
  const inColumn = columns.table && (columns.by || !from);
  const body = (
    <>
      <div className="relative">
        <Cover src={song.coverUrl} seed={song.id} className="size-9.5" />
        {isCurrent && <PlayingBars playing={isPlaying} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={clsx('flex items-center gap-1.5 font-medium', isCurrent && 'text-accent')}>
          <span className="truncate">{song.title}</span>
          {showPublicMark && (
            <Globe className="size-3.5 shrink-0 text-muted" aria-label="Public" role="img" />
          )}
          <DownloadMark songId={song.id} />
        </p>
        <p className="truncate text-xs text-muted">
          {song.artist || '—'}
          {(from ?? song.album) && (
            <span className={clsx(inColumn && '@min-[41rem]/main:hidden')}>
              {' '}
              · {from ?? song.album}
            </span>
          )}
        </p>
      </div>
      {columns.table && <span className={clsx(onlyWide, 'w-[21%]')}>{song.album}</span>}
      {columns.by && <span className={clsx(onlyWide, 'w-[13%]')}>{byline?.name}</span>}
      <span
        className={clsx(
          'flex shrink-0 items-center justify-end gap-3 pr-1 text-xs whitespace-nowrap text-muted tabular-nums',
          columns.table && (columns.bars ? '@min-[41rem]/main:w-47.5' : '@min-[41rem]/main:w-24'),
        )}
      >
        {share !== undefined && (
          <span className="hidden h-2 flex-1 @min-[41rem]/main:block" aria-hidden>
            <span
              className="block h-full rounded-sm bg-accent-soft"
              style={{ width: `${share * 100}%` }}
            />
          </span>
        )}
        {trailing ?? formatDuration(song.durationSec)}
      </span>
    </>
  );

  const items: MenuItem[] = [
    { label: 'Play', icon: <Play />, onSelect: onPlay },
    { label: 'Play next', icon: <ListEnd />, onSelect: onPlayNext },
    { label: 'Add to queue', icon: <ListPlus />, onSelect: onAddToQueue },
    ...(onAddToPlaylist
      ? [{ label: 'Add to playlist', icon: <ListMusic />, onSelect: onAddToPlaylist }]
      : []),
    ...(onRemoveFromPlaylist
      ? [{ label: 'Remove from playlist', icon: <ListX />, onSelect: onRemoveFromPlaylist }]
      : []),
    ...(onTogglePublic
      ? [
          song.isPublic
            ? { label: 'Make private', icon: <Lock />, separated: true, onSelect: onTogglePublic }
            : { label: 'Make public', icon: <Globe />, separated: true, onSelect: onTogglePublic },
        ]
      : []),
    downloaded
      ? {
          label: 'Remove download',
          separated: !onTogglePublic,
          icon: <CircleX />,
          onSelect: () => void useDownloadsStore.getState().remove([song.id]),
        }
      : {
          label: downloading ? 'Downloading…' : 'Download',
          separated: !onTogglePublic,
          icon: <Download />,
          disabled: downloading,
          onSelect: () => void useDownloadsStore.getState().download([song]),
        },
    ...(onEdit ? [{ label: 'Edit info', icon: <Pencil />, onSelect: () => onEdit(song) }] : []),
    ...(onDelete
      ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => onDelete(song) }]
      : []),
  ];

  const lead = dragHandle ?? (rank !== undefined && <span className="tabular-nums">{rank}</span>);
  const rowButton = clsx(
    'flex min-w-0 flex-1 items-center gap-3 py-2 pr-0 text-left -outline-offset-3',
    lead ? 'pl-2.5' : 'pl-4 md:pl-6',
  );

  return (
    <li
      ref={rowRef}
      style={rowStyle}
      className={clsx(
        'relative flex items-center border-b border-border pr-1.5 md:pr-4',
        selected || isCurrent ? 'bg-tint' : 'bg-bg hover:bg-hover',
        !online && !downloaded && 'opacity-45',
      )}
    >
      {lead && (
        <span className="ml-2.5 grid w-6.5 shrink-0 place-items-center text-xs text-muted md:ml-4.5">
          {lead}
        </span>
      )}

      {selectMode ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          aria-label={`Select ${song.title}`}
          onClick={() => onToggleSelected(song.id)}
          className={rowButton}
        >
          <Checkbox checked={selected} />
          {body}
        </button>
      ) : (
        <button
          type="button"
          onClick={onPlay}
          aria-label={`Play ${song.title}`}
          className={rowButton}
        >
          {body}
        </button>
      )}

      {selectMode ? (
        <span className="w-8.5 shrink-0" />
      ) : (
        <Menu
          align="end"
          header={
            <MenuHeader
              image={<Cover src={song.coverUrl} seed={song.id} className="size-9.5" />}
              title={song.title}
              subtitle={song.artist}
            />
          }
          trigger={({ toggle }) => (
            <IconButton
              label={`More options for ${song.title}`}
              icon={<EllipsisVertical className="size-[17px]" />}
              size="sm"
              onClick={toggle}
              aria-haspopup="menu"
            />
          )}
          items={items}
        />
      )}
    </li>
  );
}
