import clsx from 'clsx';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

interface SidebarLinkProps {
  to: string;
  end?: boolean;
  title?: string;
  /** Depth in the folder tree. */
  indent?: number;
  /** Shown before the name: an icon, a dot, or a folder's arrow. */
  lead?: ReactNode;
  children: ReactNode;
  count?: number | null;
  /** Shown in place of the count while the row is hovered or focused. */
  action?: ReactNode;
}

/** One line of the sidebar. */
export function SidebarLink({
  to,
  end,
  title,
  indent = 0,
  lead,
  children,
  count,
  action,
}: SidebarLinkProps) {
  return (
    <div
      className="group flex h-8 items-center rounded-[7px] text-muted hover:text-fg has-[a.active]:bg-selected has-[a.active]:text-fg"
      style={{ paddingLeft: indent * 14 }}
    >
      {lead}
      <NavLink
        to={to}
        end={end}
        title={title}
        className={clsx(
          'flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-[7px] pr-2.5',
          !lead && 'pl-2.5',
        )}
      >
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {count !== undefined && count !== null && (
          <span
            aria-hidden
            className={clsx(
              'text-xs text-muted tabular-nums',
              action && 'group-focus-within:hidden group-hover:hidden',
            )}
          >
            {count}
          </span>
        )}
      </NavLink>
      {action && (
        <span className="hidden shrink-0 pr-0.5 group-focus-within:block group-hover:block">
          {action}
        </span>
      )}
    </div>
  );
}
