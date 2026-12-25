import clsx from 'clsx';
import { AudioLines } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ProfileMenu } from '@/features/auth/ProfileMenu';
import { SidebarPinned } from '@/features/discover/SidebarPinned';
import { OfflineBadge } from '@/features/offline/OfflineBadge';
import { SidebarPlaylists } from '@/features/playlists/SidebarPlaylists';
import { UploadBadge } from '@/features/upload/UploadBadge';
import { NAV_ITEMS } from './navItems';

/** Desktop (md+) left sidebar. */
export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-2 border-r border-border bg-surface p-3 md:flex">
      <div className="flex items-center gap-2 px-3 py-3 text-lg font-bold">
        <AudioLines className="size-6 text-accent" aria-hidden />
        Strum
        <OfflineBadge className="ml-auto" />
      </div>

      <nav aria-label="Main">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg',
                  )
                }
              >
                <Icon className="size-5" aria-hidden />
                {label}
                {to === '/library' && <UploadBadge className="ml-auto" />}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <SidebarPinned />
      <SidebarPlaylists />

      <div className="border-t border-border pt-2">
        <ProfileMenu variant="full" align="start" up />
      </div>
    </aside>
  );
}
