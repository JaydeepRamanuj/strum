import {
  CheckSquare,
  Download,
  Globe,
  Library,
  ListPlus,
  Lock,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { SearchField } from '@/components/SearchField';
import { Segmented } from '@/components/Segmented';
import { Select } from '@/components/Select';
import { PageHeader } from '@/components/PageHeader';
import { Spinner } from '@/components/Spinner';
import { PinnedLibrarySection } from '@/features/discover/PinnedLibrarySection';
import { FolderContents } from '@/features/folders/FolderContents';
import { NewItemMenu } from '@/features/folders/NewItemMenu';
import { DownloadsList } from '@/features/offline/DownloadsList';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { LIBRARY_SOURCE, usePlayerStore } from '@/features/player/playerStore';
import { LibraryPodcasts } from '@/features/podcasts/LibraryPodcasts';
import { UploadBadge } from '@/features/upload/UploadBadge';
import { useSongActions } from './useSongActions';
import { useDeleteSongs } from './useDeleteSongs';
import { useSongVisibility } from './useSongVisibility';
import { SongList } from './SongList';
import { SongRow } from './SongRow';
import { filterSongs, SONG_SORT_LABELS, sortSongs, type SongSort } from './sortSongs';
import { useSongs } from './useSongs';

type LibraryView = 'songs' | 'playlists' | 'podcasts' | 'downloads';

const VIEWS: { id: LibraryView; label: string }[] = [
  { id: 'songs', label: 'Songs' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'podcasts', label: 'Podcasts' },
  { id: 'downloads', label: 'Downloads' },
];

const isView = (v: string | null): v is LibraryView => VIEWS.some((view) => view.id === v);

export function LibraryPage() {
  const { songs, loading, error } = useSongs();
  // Keeps downloaded copies' titles and covers in step with edits.
  useEffect(() => useDownloadsStore.getState().refreshInfo(songs), [songs]);
  const currentId = usePlayerStore((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const viewParam = params.get('view');
  const view: LibraryView = isView(viewParam) ? viewParam : 'songs';

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SongSort>('recent');
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const { deleteSongs, busy: deleting } = useDeleteSongs();
  const { setPublic, busy: sharing } = useSongVisibility();
  const busy = deleting || sharing;
  const actions = useSongActions();

  const visible = useMemo(() => sortSongs(filterSongs(songs, query), sort), [songs, query, sort]);

  const switchView = (next: LibraryView) => {
    setParams(next === 'songs' ? {} : { view: next }, { replace: true });
    exitSelectMode();
  };

  const toggleSelected = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelected(new Set());
  };

  const deleteSelected = async () => {
    const ids = [...selected];
    await deleteSongs(ids, ids.length === 1 ? 'Deleted 1 song' : `Deleted ${ids.length} songs`);
    exitSelectMode();
  };

  const selectedSongs = songs.filter((s) => selected.has(s.id));
  // "Make public" when any selected song is private; otherwise the batch can only go private.
  const bulkToPublic = selectedSongs.some((s) => !s.isPublic);

  const shareSelected = async () => {
    if (await setPublic(selectedSongs, bulkToPublic)) exitSelectMode();
  };

  const subtitle = loading
    ? 'Loading your songs…'
    : `${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`;

  return (
    <>
      <PageHeader
        title="Library"
        subtitle={
          {
            songs: subtitle,
            playlists: 'Playlists and folders',
            podcasts: 'Series and episodes you uploaded',
            downloads: 'Saved on this device',
          }[view]
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => navigate(view === 'podcasts' ? '/podcasts/upload' : '/upload')}
            >
              {view === 'podcasts' ? <Plus aria-hidden /> : <Upload aria-hidden />}
              {view === 'podcasts' ? 'New podcast' : 'Upload'}
              <UploadBadge />
            </Button>
            {view === 'songs' && songs.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
              >
                {selectMode ? <X aria-hidden /> : <CheckSquare aria-hidden />}
                {selectMode ? 'Cancel' : 'Select'}
              </Button>
            )}
            {view === 'playlists' && <NewItemMenu folderId={null} />}
          </>
        }
      />

      <div className="px-4 pb-3.5 md:px-6">
        <Segmented label="Library view" value={view} onChange={switchView} options={VIEWS} />
      </div>

      {view === 'playlists' && (
        <>
          <PinnedLibrarySection />
          <FolderContents folderId={null} />
        </>
      )}

      {view === 'podcasts' && <LibraryPodcasts />}

      {view === 'downloads' && <DownloadsList />}

      {view === 'songs' && loading && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading songs" />
        </div>
      )}

      {view === 'songs' && !loading && error && (
        <EmptyState
          icon={<Library />}
          title="Couldn't load your library"
          description="Check your connection. Your songs will appear once you're back online."
        />
      )}

      {view === 'songs' && !loading && !error && songs.length === 0 && (
        <EmptyState
          icon={<Library />}
          title="No songs yet"
          description="Upload your first song to start building your library."
          action={<UploadCta onUpload={() => navigate('/upload')} />}
        />
      )}

      {view === 'songs' && !loading && !error && songs.length > 0 && (
        <div className="pb-7">
          <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-6">
            <SearchField
              label="Filter songs"
              value={query}
              onChange={setQuery}
              placeholder="Filter songs"
              className="flex-[1_1_10rem] md:max-w-80"
            />
            <Select
              label="Sort by"
              value={sort}
              onChange={setSort}
              options={(Object.keys(SONG_SORT_LABELS) as SongSort[]).map((key) => ({
                value: key,
                label: SONG_SORT_LABELS[key],
              }))}
            />
          </div>

          {selectMode && (
            <div className="sticky top-0 z-10 -mb-px flex flex-wrap items-center gap-2 border-y border-border bg-surface px-4 py-2.5 md:px-6">
              <span className="tabular-nums">{selected.size} selected</span>
              <Button
                variant="ghost"
                size="sm"
                className="mr-auto"
                onClick={() => setSelected(new Set(visible.map((s) => s.id)))}
              >
                Select all
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => actions.addToPlaylist([...selected])}
                disabled={selected.size === 0 || busy}
              >
                <ListPlus aria-hidden />
                Add to playlist
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  void useDownloadsStore
                    .getState()
                    .download(songs.filter((s) => selected.has(s.id)));
                  exitSelectMode();
                }}
                disabled={selected.size === 0 || busy}
              >
                <Download aria-hidden />
                Download
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={shareSelected}
                disabled={selected.size === 0 || busy}
              >
                {bulkToPublic || selected.size === 0 ? <Globe aria-hidden /> : <Lock aria-hidden />}
                {bulkToPublic || selected.size === 0 ? 'Make public' : 'Make private'}
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={deleteSelected}
                disabled={selected.size === 0 || busy}
              >
                <Trash2 aria-hidden />
                Delete
              </Button>
            </div>
          )}

          {visible.length === 0 ? (
            <p className="px-4 py-7 text-center text-muted">No songs match “{query}”.</p>
          ) : (
            <SongList lead={selectMode}>
              {visible.map((song, i) => (
                <SongRow
                  key={song.id}
                  song={song}
                  selectMode={selectMode}
                  selected={selected.has(song.id)}
                  isCurrent={song.id === currentId}
                  isPlaying={isPlaying}
                  onToggleSelected={toggleSelected}
                  onPlay={() => usePlayerStore.getState().playList(visible, i, LIBRARY_SOURCE)}
                  onPlayNext={() => usePlayerStore.getState().playNext(song)}
                  onAddToQueue={() => usePlayerStore.getState().addToQueue(song)}
                  onEdit={actions.editSong}
                  onDelete={actions.deleteSong}
                  onTogglePublic={() => actions.togglePublic(song)}
                  onAddToPlaylist={() => actions.addToPlaylist([song.id])}
                />
              ))}
            </SongList>
          )}
        </div>
      )}

      {actions.dialogs}
    </>
  );
}

function UploadCta({ onUpload }: { onUpload: () => void }) {
  return (
    <Button onClick={onUpload}>
      <Upload aria-hidden />
      Upload your first song
    </Button>
  );
}
