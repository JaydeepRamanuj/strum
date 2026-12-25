import { ArrowLeft, History, Mic2, Play, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { EmptyState } from '@/components/EmptyState';
import { textLinkClass } from '@/components/fieldStyles';
import { PageHeader } from '@/components/PageHeader';
import { SearchField } from '@/components/SearchField';
import { SectionHeading } from '@/components/SectionHeading';
import { useSongActions } from '@/features/library/useSongActions';
import { SongList } from '@/features/library/SongList';
import { SongRow } from '@/features/library/SongRow';
import { useSongs } from '@/features/library/useSongs';
import { usePlaylists } from '@/features/playlists/usePlaylists';
import { PlaylistCover } from '@/features/playlists/PlaylistCover';
import { PodcastCover } from '@/features/podcasts/PodcastCover';
import { podcastSize } from '@/features/podcasts/progress';
import { useListenable } from '@/features/podcasts/usePodcasts';
import { usePlayerStore } from '@/features/player/playerStore';
import { resolvePlaylistSongs } from '@/features/playlists/resolvePlaylistSongs';
import { normalizeText } from '@/lib/keywords';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import type { Song } from '@/types/song';
import { podcastHits } from './podcastHits';
import { clearRecentSearches, loadRecentSearches, rememberSearch } from './recentSearches';
import { buildSearchIndex, runSearch } from './searchEngine';

/** Result caps per group. The song cap shows a note; there is no paging yet. */
const SONG_LIMIT = 50;
const GROUP_LIMIT = 8;

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const artistParam = params.get('artist');
  const albumParam = params.get('album');

  const { songs: library, loading } = useSongs();
  const { playlists } = usePlaylists();
  const currentId = usePlayerStore((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const actions = useSongActions();

  const [input, setInput] = useState(query);
  const [recent, setRecent] = useState<string[]>(loadRecentSearches);
  const debounced = useDebouncedValue(input, 200);

  // The URL follows the typed text (after the 200 ms pause) so results can be linked and go back.
  useEffect(() => {
    if (debounced === query) return;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debounced.trim()) next.set('q', debounced);
        else next.delete('q');
        next.delete('artist');
        next.delete('album');
        return next;
      },
      { replace: true },
    );
  }, [debounced, query, setParams]);

  const index = useMemo(() => buildSearchIndex(library), [library]);
  const results = useMemo(() => runSearch(index, playlists, query), [index, playlists, query]);
  const allPodcasts = useListenable();
  const podcasts = useMemo(() => podcastHits(allPodcasts, query), [allPodcasts, query]);
  const source = { type: 'search' as const, name: `Search “${query}”` };

  const remember = (text: string) => setRecent((prev) => rememberSearch(prev, text));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    remember(input);
  };

  const browse = (kind: 'artist' | 'album', name: string, artist?: string) => {
    remember(query);
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('artist');
      next.delete('album');
      next.set(kind, name);
      if (kind === 'album' && artist) next.set('artist', artist);
      return next;
    });
  };

  const backToResults = () =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('artist');
      next.delete('album');
      return next;
    });

  const rowsFor = (list: Song[]) =>
    list.map((song, i) => (
      <SongRow
        key={song.id}
        song={song}
        selectMode={false}
        selected={false}
        isCurrent={song.id === currentId}
        isPlaying={isPlaying}
        onToggleSelected={() => undefined}
        onPlay={() => usePlayerStore.getState().playList(list, i, source)}
        onPlayNext={() => usePlayerStore.getState().playNext(song)}
        onAddToQueue={() => usePlayerStore.getState().addToQueue(song)}
        onEdit={actions.editSong}
        onDelete={actions.deleteSong}
        onTogglePublic={() => actions.togglePublic(song)}
        onAddToPlaylist={() => actions.addToPlaylist([song.id])}
      />
    ));

  // ---- browse an artist or album -------------------------------------------------------
  if (artistParam || albumParam) {
    const albumKey = albumParam ? normalizeText(albumParam) : null;
    const artistKey = normalizeText(artistParam ?? albumParam ?? '');
    const artistOfAlbum = albumParam ? normalizeText(artistParam ?? '') : null;
    const songs = library.filter((s) =>
      albumKey
        ? normalizeText(s.album ?? '') === albumKey &&
          (artistOfAlbum ? normalizeText(s.artist) === artistOfAlbum : true)
        : normalizeText(s.artist) === artistKey,
    );
    const title = albumParam ?? artistParam ?? '';
    const browseSource = { type: 'search' as const, name: title };

    return (
      <div className="pb-7">
        <div className="flex min-h-11 items-center px-3 pt-2.5 md:px-5 md:pt-3">
          <button
            type="button"
            onClick={backToResults}
            className="inline-flex items-center gap-1.5 rounded-[7px] py-1.5 pr-2 pl-1 text-muted hover:text-fg"
          >
            <ArrowLeft className="size-4.5" aria-hidden />
            Back to results
          </button>
        </div>
        <PageHeader
          title={title}
          subtitle={`${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`}
          actions={
            <Button
              onClick={() => usePlayerStore.getState().playList(songs, 0, browseSource)}
              disabled={songs.length === 0}
            >
              <Play className="fill-current" aria-hidden />
              Play all
            </Button>
          }
        />
        <SongList>{rowsFor(songs)}</SongList>
        {actions.dialogs}
      </div>
    );
  }

  // ---- search form and results ----------------------------------------------------------
  const hasQuery = query.trim().length > 0;
  const noResults =
    hasQuery &&
    results.songs.length === 0 &&
    results.artists.length === 0 &&
    results.albums.length === 0 &&
    results.playlists.length === 0 &&
    podcasts.length === 0;

  const line =
    'flex min-h-14 w-full items-center gap-3 border-b border-border px-4 py-2 text-left hover:bg-hover md:px-6';
  const lines = 'border-t border-border @min-[41rem]/main:grid @min-[41rem]/main:grid-cols-2';
  const text = (title: string, note: string) => (
    <span className="min-w-0 flex-1">
      <span className="block truncate font-medium">{title}</span>
      <span className="block truncate text-xs text-muted">{note}</span>
    </span>
  );
  const songCount = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;

  return (
    <div className="pb-7">
      <PageHeader title="Search" />
      <form onSubmit={submit} role="search" className="px-4 pb-3 md:px-6">
        <SearchField
          large
          label="Search songs, artists, albums, playlists and podcasts"
          value={input}
          onChange={setInput}
          placeholder="Songs, artists, playlists, podcasts"
        />
      </form>

      {!hasQuery &&
        (recent.length > 0 ? (
          <section>
            <SectionHeading
              action={
                <button
                  type="button"
                  className={textLinkClass}
                  onClick={() => {
                    clearRecentSearches();
                    setRecent([]);
                  }}
                >
                  Clear
                </button>
              }
            >
              Recent searches
            </SectionHeading>
            <ul className="border-t border-border">
              {recent.map((item) => (
                <li key={item}>
                  <button type="button" onClick={() => setInput(item)} className={line}>
                    <History className="size-4 text-muted" aria-hidden />
                    <span className="truncate">{item}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <EmptyState
            icon={<Search />}
            title="Search your library"
            description="Find songs, artists, albums, playlists and podcasts."
          />
        ))}

      {hasQuery && loading && <p className="px-4 text-muted md:px-6">Loading…</p>}

      {hasQuery && !loading && noResults && (
        <EmptyState
          icon={<Search />}
          title={`Nothing matches “${query}”`}
          description="Check the spelling, or try a shorter word."
        />
      )}

      {hasQuery && !loading && !noResults && (
        <>
          {results.songs.length > 0 && (
            <section>
              <SectionHeading>Songs</SectionHeading>
              <SongList>{rowsFor(results.songs.slice(0, SONG_LIMIT).map((h) => h.song))}</SongList>
              {results.songs.length > SONG_LIMIT && (
                <p className="px-4 pt-2 text-xs text-muted md:px-6">
                  Showing the top {SONG_LIMIT} of {results.songs.length} songs. Narrow your search
                  to see more.
                </p>
              )}
            </section>
          )}

          {results.artists.length > 0 && (
            <section>
              <SectionHeading>Artists</SectionHeading>
              <ul className={lines}>
                {results.artists.slice(0, GROUP_LIMIT).map((artist) => (
                  <li key={artist.name}>
                    <button
                      type="button"
                      onClick={() => browse('artist', artist.name)}
                      className={line}
                    >
                      <span className="grid size-9.5 shrink-0 place-items-center rounded-full border border-border bg-surface">
                        <Mic2 className="size-4 text-muted" aria-hidden />
                      </span>
                      {text(artist.name, songCount(artist.count))}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {results.albums.length > 0 && (
            <section>
              <SectionHeading>Albums</SectionHeading>
              <ul className={lines}>
                {results.albums.slice(0, GROUP_LIMIT).map((album) => (
                  <li key={`${album.name}|${album.artist}`}>
                    <button
                      type="button"
                      onClick={() => browse('album', album.name, album.artist)}
                      className={line}
                    >
                      <Cover
                        src={album.sample.coverUrl}
                        seed={album.sample.id}
                        className="size-9.5"
                      />
                      {text(album.name, album.artist)}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {results.playlists.length > 0 && (
            <section>
              <SectionHeading>Playlists</SectionHeading>
              <ul className={lines}>
                {results.playlists.slice(0, GROUP_LIMIT).map(({ playlist }) => (
                  <li key={playlist.id}>
                    <Link
                      to={`/playlist/${playlist.id}`}
                      onClick={() => remember(query)}
                      className={line}
                    >
                      <PlaylistCover
                        coverUrl={playlist.coverUrl}
                        songs={resolvePlaylistSongs(playlist.songIds.slice(0, 4), library)}
                        seed={playlist.id}
                        className="size-9.5"
                      />
                      {text(playlist.name, songCount(playlist.songIds.length))}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {podcasts.length > 0 && (
            <section>
              <SectionHeading>Podcasts</SectionHeading>
              <ul className={lines}>
                {podcasts.slice(0, GROUP_LIMIT).map((podcast) => (
                  <li key={podcast.id}>
                    <Link
                      to={`/podcast/${podcast.id}`}
                      onClick={() => remember(query)}
                      className={line}
                    >
                      <PodcastCover podcast={podcast} small className="w-9.5" />
                      {text(
                        podcast.title,
                        `${podcast.owner?.name ?? 'You'}, ${podcastSize(podcast)}`,
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {actions.dialogs}
    </div>
  );
}
