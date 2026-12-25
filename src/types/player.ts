/** Where the current queue came from, shown as "Playing from …". */
export interface PlaySource {
  type:
    | 'library'
    | 'playlist'
    | 'search'
    | 'discover'
    | 'trending'
    | 'top'
    | 'recent'
    | 'downloads'
    | 'room'
    | 'podcast';
  id?: string;
  name: string;
}

export type RepeatMode = 'off' | 'all' | 'one';
