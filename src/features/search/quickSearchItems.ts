import {
  Compass,
  Download,
  House,
  Library,
  Podcast,
  Radio,
  Settings,
  TrendingUp,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import type { PublicPlaylist } from '@/features/discover/publicPlaylists';
import { normalizeText } from '@/lib/keywords';
import type { Podcast as PodcastDoc } from '@/types/podcast';
import type { Playlist } from '@/types/playlist';
import type { Song } from '@/types/song';

export type QuickSearchItem =
  | { kind: 'song'; song: Song }
  | { kind: 'playlist'; id: string; name: string; to: string; songIds: string[] }
  | { kind: 'podcast'; podcast: PodcastDoc }
  | { kind: 'page'; label: string; to: string; icon: LucideIcon }
  | { kind: 'search'; query: string };

export const QUICK_PAGES = [
  { label: 'Home', to: '/', icon: House },
  { label: 'Discover', to: '/discover', icon: Compass },
  { label: 'Rooms', to: '/rooms', icon: Radio },
  { label: 'Podcasts', to: '/podcasts', icon: Podcast },
  { label: 'Trending', to: '/trending', icon: TrendingUp },
  { label: 'Library', to: '/library', icon: Library },
  { label: 'Downloads', to: '/library?view=downloads', icon: Download },
  { label: 'Upload songs', to: '/upload', icon: Upload },
  { label: 'Upload a podcast', to: '/podcasts/upload', icon: Upload },
  { label: 'Settings and themes', to: '/settings', icon: Settings },
];

const MAX_SONGS = 5;
const MAX_PLAYLISTS = 4;
const MAX_PODCASTS = 3;

/** What quick search offers: only pages before anything is typed, then songs, playlists and podcasts first. */
export function quickSearchItems(
  query: string,
  songs: Song[],
  own: Playlist[],
  shared: PublicPlaylist[],
  podcasts: PodcastDoc[] = [],
): QuickSearchItem[] {
  const words = normalizeText(query).split(' ').filter(Boolean);
  const matches = (...texts: (string | null)[]) => {
    const text = normalizeText(texts.filter(Boolean).join(' '));
    return words.every((w) => text.includes(w));
  };
  const pages = QUICK_PAGES.filter((p) => matches(p.label)).map((p): QuickSearchItem => ({
    kind: 'page',
    ...p,
  }));
  if (words.length === 0) return pages;

  const ownIds = new Set(own.map((p) => p.id));
  const playlists = [
    ...own.map((p) => ({ ...p, to: `/playlist/${p.id}` })),
    ...shared
      .filter((p) => !ownIds.has(p.id))
      .map((p) => ({ ...p, to: `/discover/playlist/${p.id}` })),
  ];
  return [
    ...songs
      .filter((s) => matches(s.title, s.artist, s.album))
      .slice(0, MAX_SONGS)
      .map((song): QuickSearchItem => ({ kind: 'song', song })),
    ...playlists
      .filter((p) => matches(p.name))
      .slice(0, MAX_PLAYLISTS)
      .map(({ id, name, to, songIds }): QuickSearchItem => {
        return { kind: 'playlist', id, name, to, songIds };
      }),
    ...podcasts
      .filter((p) => matches(p.title))
      .slice(0, MAX_PODCASTS)
      .map((podcast): QuickSearchItem => ({ kind: 'podcast', podcast })),
    ...pages,
    { kind: 'search', query: query.trim() },
  ];
}
