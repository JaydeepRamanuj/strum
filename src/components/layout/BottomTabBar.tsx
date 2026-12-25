import clsx from 'clsx';
import { Link, useLocation } from 'react-router-dom';
import { UploadBadge } from '@/features/upload/UploadBadge';
import { isActive, TAB_ITEMS } from './navItems';

/** Mobile (<md) bottom tab bar. Uploads in progress show on Library, where Upload lives. */
export function BottomTabBar() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Main"
      className="shrink-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-tabbar grid-cols-5">
        {TAB_ITEMS.map((item) => {
          const on = isActive(item, pathname);
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={on ? 'page' : undefined}
                className={clsx(
                  'flex h-full min-w-0 flex-col items-center justify-center gap-1 text-2xs',
                  on ? 'text-accent' : 'text-muted',
                )}
              >
                <span className="relative">
                  <item.icon className="size-5" aria-hidden />
                  {item.to === '/library' && (
                    <UploadBadge className="absolute -top-2 left-3.5 text-[11px]" />
                  )}
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
