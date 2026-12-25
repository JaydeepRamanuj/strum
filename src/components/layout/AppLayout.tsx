import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Spinner } from '@/components/Spinner';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { PlayerBar } from '@/features/player/PlayerBar';
import { QueuePanel } from '@/features/player/QueuePanel';
import { usePlayerKeyboard } from '@/features/player/usePlayerKeyboard';
import { useOfflineDownloads } from '@/features/offline/useOfflineDownloads';
import { OfflineBanner } from '@/features/pwa/OfflineBanner';
import { useIosInstallHint } from '@/features/pwa/useInstallApp';
import { QuickSearch } from '@/features/search/QuickSearch';
import { BottomTabBar } from './BottomTabBar';
import { Sidebar } from './Sidebar';

/**
 * Desktop: sidebar | page | queue, with a player bar along the bottom.
 * Mobile: the page, then a mini-player and the tab bar. Now Playing has the whole screen there.
 */
export function AppLayout() {
  usePlayerKeyboard();
  useIosInstallHint();
  useOfflineDownloads();
  const { pathname } = useLocation();
  const fullScreen = pathname === '/now-playing';

  // Each page starts at its top.
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [pathname]);

  return (
    <div className="flex h-dvh flex-col">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        {/* min-w-0: without it, long nowrap titles widen the page past the phone screen. */}
        <div className="flex min-w-0 flex-1 flex-col pt-[env(safe-area-inset-top)]">
          <OfflineBanner />
          {/* Lists and grids fit themselves to this area's width (@container/main). */}
          <main
            ref={mainRef}
            className="@container/main min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto overscroll-contain"
          >
            <Suspense
              fallback={
                <div className="flex justify-center py-24">
                  <Spinner label="Loading" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </div>
        <QueuePanel />
      </div>
      <PlayerBar />
      {!fullScreen && (
        <>
          <MiniPlayer />
          <BottomTabBar />
        </>
      )}
      <QuickSearch />
    </div>
  );
}
