import { createContext } from 'react';

/** Which columns the rows of a `SongList` line up with. */
export interface SongColumns {
  /** Album and other columns appear when the page is wide enough. */
  table: boolean;
  /** There is a column for who shared or added the song. */
  by: boolean;
  /** The last column also holds a bar (Trending). */
  bars: boolean;
}

export const SongListContext = createContext<SongColumns>({ table: false, by: false, bars: false });
