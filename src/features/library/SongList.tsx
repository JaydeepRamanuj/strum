import clsx from 'clsx';
import { useMemo, type ReactNode } from 'react';
import { SongListContext } from './songListContext';

interface SongListProps {
  /** `SongRow`s. */
  children: ReactNode;
  /** Keeps two-line rows at every width, without column headings. */
  plain?: boolean;
  /** Heading of the column that says who a song comes from. No column without it. */
  by?: string;
  /** Heading of the last column. */
  trailing?: string;
  /** The last column holds a bar next to its text. */
  bars?: boolean;
  /** Rows start with something narrow: a rank or a drag handle. */
  lead?: boolean;
  label?: string;
}

/**
 * Songs, divided by hairlines from edge to edge. On a wide page it is a table with columns, on a
 * narrow one the same details sit on a second line. Not indented by the page.
 */
export function SongList({
  children,
  plain = false,
  by,
  trailing = 'Length',
  bars = false,
  lead = false,
  label,
}: SongListProps) {
  const columns = useMemo(() => ({ table: !plain, by: !!by, bars }), [plain, by, bars]);
  return (
    <SongListContext value={columns}>
      {!plain && (
        <div
          aria-hidden
          className="hidden h-9 items-center border-y border-border pr-1.5 text-xs text-muted md:pr-4 @min-[41rem]/main:flex"
        >
          <span className={clsx('min-w-0 flex-1', lead ? 'pl-13.5 md:pl-13.5' : 'pl-4 md:pl-6')}>
            Title
          </span>
          <span className="w-[21%] shrink-0 pl-3">Album</span>
          {by && <span className="w-[13%] shrink-0 pl-3">{by}</span>}
          <span className={clsx('shrink-0 pr-1 text-right', bars ? 'w-47.5' : 'w-24')}>
            {trailing}
          </span>
          <span className="w-8.5 shrink-0" />
        </div>
      )}
      <ul
        aria-label={label}
        className={clsx('border-t border-border', !plain && '@min-[41rem]/main:border-t-0')}
      >
        {children}
      </ul>
    </SongListContext>
  );
}
