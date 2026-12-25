import clsx from 'clsx';
import { AudioLines, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { ProfileMenu } from '@/features/auth/ProfileMenu';
import { SidebarPinned } from '@/features/discover/SidebarPinned';
import { OfflineBadge } from '@/features/offline/OfflineBadge';
import { SidebarPlaylists } from '@/features/playlists/SidebarPlaylists';
import { SidebarLive } from '@/features/rooms/SidebarLive';
import { useQuickSearch } from '@/features/search/quickSearchStore';
import { UploadBadge } from '@/features/upload/UploadBadge';
import { isActive, SIDEBAR_ITEMS } from './navItems';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

/** Desktop (md+) left sidebar. */
export function Sidebar() {
  const { pathname } = useLocation();
  const openSearch = useQuickSearch((s) => s.show);

  return (
    <aside className="hidden w-55 shrink-0 flex-col border-r border-border bg-surface px-2.5 pt-3 pb-2 md:flex">
      <div className="flex items-center gap-2 px-2 pt-1 pb-3 text-base font-semibold">
        <AudioLines className="size-4.5 text-accent" aria-hidden />
        Strum
        <OfflineBadge className="ml-auto" />
      </div>

      <button
        type="button"
        onClick={openSearch}
        className="mb-2.5 flex h-8.5 items-center gap-2.5 rounded-[9px] border border-border bg-bg px-2.5 text-left text-muted hover:border-fg/30"
      >
        <Search className="size-4" aria-hidden />
        <span className="flex-1">Search</span>
        <kbd className="rounded-[5px] border border-border px-1.5 font-sans text-2xs">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>

      <nav aria-label="Main">
        <ul>
          {SIDEBAR_ITEMS.map((item) => {
            const on = isActive(item, pathname);
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={on ? 'page' : undefined}
                  className={clsx(
                    'flex h-8 items-center gap-2.5 rounded-[7px] px-2.5',
                    on ? 'bg-selected text-fg' : 'text-muted hover:text-fg',
                  )}
                >
                  <item.icon className="size-[17px]" aria-hidden />
                  {item.label}
                  {item.to === '/library' && <UploadBadge className="ml-auto" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="-mx-2.5 min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto px-2.5">
        <SidebarLive />
        <SidebarPinned />
        <SidebarPlaylists />
      </div>

      <div className="pt-2">
        <ProfileMenu variant="full" align="start" />
      </div>
    </aside>
  );
}
