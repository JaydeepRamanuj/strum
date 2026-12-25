import clsx from 'clsx';
import { CornerDownLeft, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Cover } from '@/components/Cover';
import { usePublicPlaylists } from '@/features/discover/usePublicPlaylists';
import { usePlayableSongs } from '@/features/discover/usePublicSongs';
import { usePlayerStore } from '@/features/player/playerStore';
import { PlaylistCover } from '@/features/playlists/PlaylistCover';
import { resolvePlaylistSongs } from '@/features/playlists/resolvePlaylistSongs';
import { usePlaylists } from '@/features/playlists/usePlaylists';
import { PodcastCover } from '@/features/podcasts/PodcastCover';
import { useListenable } from '@/features/podcasts/usePodcasts';
import { quickSearchItems, type QuickSearchItem } from './quickSearchItems';
import { useQuickSearch } from './quickSearchStore';

/** ⌘K / Ctrl K: play a song, open a playlist or podcast, or go to a page by typing part of its name. */
export function QuickSearch() {
  const { open, show, hide } = useQuickSearch();

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      if (useQuickSearch.getState().open) hide();
      // A dialog is open: leave it alone.
      else if (!document.querySelector('[role="dialog"]')) show();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, hide]);

  return open ? <QuickSearchDialog onClose={hide} /> : null;
}

function QuickSearchDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { songs } = usePlayableSongs();
  const { playlists: own } = usePlaylists();
  const { playlists: shared } = usePublicPlaylists();
  const podcasts = useListenable();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const items = useMemo(
    () => quickSearchItems(query, songs, own, shared, podcasts),
    [query, songs, own, shared, podcasts],
  );
  const at = Math.min(selected, items.length - 1);

  useEffect(() => {
    listRef.current?.children[at]?.scrollIntoView?.({ block: 'nearest' });
  }, [at]);

  const choose = (item: QuickSearchItem | undefined) => {
    if (!item) return;
    onClose();
    if (item.kind === 'song') {
      const found = items.flatMap((i) => (i.kind === 'song' ? [i.song] : []));
      usePlayerStore
        .getState()
        .playList(found, found.indexOf(item.song), { type: 'search', name: `Search “${query}”` });
    } else if (item.kind === 'search') {
      navigate(`/search?q=${encodeURIComponent(item.query)}`);
    } else if (item.kind === 'podcast') {
      navigate(`/podcast/${item.podcast.id}`);
    } else {
      navigate(item.to);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setSelected((at + step + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(items[at]);
    } else if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Tab') {
      e.preventDefault();
    }
  };

  const row = (item: QuickSearchItem): { image: ReactNode; title: string; note?: string } => {
    switch (item.kind) {
      case 'song':
        return {
          image: <Cover src={item.song.coverUrl} seed={item.song.id} className="size-8.5" />,
          title: item.song.title,
          note: item.song.artist,
        };
      case 'playlist':
        return {
          image: (
            <PlaylistCover
              coverUrl={null}
              songs={resolvePlaylistSongs(item.songIds.slice(0, 4), songs)}
              seed={item.id}
              className="size-8.5"
            />
          ),
          title: item.name,
          note: 'Playlist',
        };
      case 'podcast':
        return {
          image: <PodcastCover podcast={item.podcast} small className="w-8.5" />,
          title: item.podcast.title,
          note: item.podcast.kind === 'series' ? 'Series' : 'Podcast episode',
        };
      case 'page':
        return { image: <item.icon className="size-4" aria-hidden />, title: item.label };
      case 'search':
        return {
          image: <Search className="size-4" aria-hidden />,
          title: `Search your library for “${item.query}”`,
        };
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center md:pt-[11dvh]">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search or jump to"
        onKeyDown={onKeyDown}
        className="relative flex max-h-[82dvh] w-full flex-col rounded-b-[14px] border border-border bg-surface pt-[env(safe-area-inset-top)] shadow-pop md:w-[580px] md:rounded-[14px]"
      >
        <label className="flex h-13.5 shrink-0 items-center gap-3 border-b border-border px-4 text-muted">
          <Search className="size-4.5" aria-hidden />
          <input
            autoFocus
            role="combobox"
            aria-expanded
            aria-controls="quick-search-list"
            aria-activedescendant={`quick-search-${at}`}
            aria-label="Search or jump to"
            placeholder="Search or jump to"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-base text-fg outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-[5px] border border-border px-1.5 text-2xs hover:text-fg"
          >
            Esc
          </button>
        </label>
        <ul
          ref={listRef}
          id="quick-search-list"
          role="listbox"
          aria-label="Results"
          className="overflow-y-auto p-2"
        >
          {items.map((item, i) => {
            const { image, title, note } = row(item);
            return (
              <li
                key={`${item.kind}-${i}`}
                id={`quick-search-${i}`}
                role="option"
                aria-selected={i === at}
                onPointerMove={() => setSelected(i)}
                onClick={() => choose(item)}
                className={clsx(
                  'flex min-h-11.5 items-center gap-3 rounded-lg px-2.5 py-1.5',
                  i === at && 'bg-selected',
                )}
              >
                <span className="grid w-8.5 shrink-0 place-items-center text-muted">{image}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{title}</span>
                  {note && <span className="block truncate text-xs text-muted">{note}</span>}
                </span>
                {i === at && <CornerDownLeft className="size-4 text-muted" aria-hidden />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
