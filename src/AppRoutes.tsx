import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { PlayerSession } from '@/components/layout/PlayerSession';
import { NotFoundPage } from '@/components/NotFoundPage';
import { Spinner } from '@/components/Spinner';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { HomePage } from '@/features/home/HomePage';

// Every page except Home loads on demand, so the first screen downloads less.
const named = <T extends Record<string, React.ComponentType>, K extends keyof T>(
  load: () => Promise<T>,
  name: K,
) => lazy(() => load().then((m) => ({ default: m[name] })));

const DiscoverPage = named(() => import('@/features/discover/DiscoverPage'), 'DiscoverPage');
const DiscoverArtistPage = named(
  () => import('@/features/discover/DiscoverArtistPage'),
  'DiscoverArtistPage',
);
const DiscoverPlaylistPage = named(
  () => import('@/features/discover/DiscoverPlaylistPage'),
  'DiscoverPlaylistPage',
);
const FolderPage = named(() => import('@/features/folders/FolderPage'), 'FolderPage');
const LibraryPage = named(() => import('@/features/library/LibraryPage'), 'LibraryPage');
const NowPlayingPage = named(() => import('@/features/player/NowPlayingPage'), 'NowPlayingPage');
const PlaylistPage = named(() => import('@/features/playlists/PlaylistPage'), 'PlaylistPage');
const RoomPage = named(() => import('@/features/rooms/RoomPage'), 'RoomPage');
const RoomsPage = named(() => import('@/features/rooms/RoomsPage'), 'RoomsPage');
const SearchPage = named(() => import('@/features/search/SearchPage'), 'SearchPage');
const SettingsPage = named(() => import('@/features/settings/SettingsPage'), 'SettingsPage');
const TrendingPage = named(() => import('@/features/stats/TrendingPage'), 'TrendingPage');
const UploadPage = named(() => import('@/features/upload/UploadPage'), 'UploadPage');

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<PlayerSession />}>
          <Route
            path="/now-playing"
            element={
              <Suspense
                fallback={
                  <div className="flex justify-center py-24">
                    <Spinner label="Loading" />
                  </div>
                }
              >
                <NowPlayingPage />
              </Suspense>
            }
          />
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="library" element={<LibraryPage />} />
            <Route path="upload" element={<UploadPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="discover" element={<DiscoverPage />} />
            <Route path="discover/playlist/:id" element={<DiscoverPlaylistPage />} />
            <Route path="discover/artist/:key" element={<DiscoverArtistPage />} />
            <Route path="trending" element={<TrendingPage />} />
            <Route path="top" element={<Navigate to="/trending?tab=mine" replace />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="rooms/:id" element={<RoomPage />} />
            <Route path="downloads" element={<Navigate to="/library?view=downloads" replace />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="playlist/:id" element={<PlaylistPage />} />
            <Route path="folder/:id" element={<FolderPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
