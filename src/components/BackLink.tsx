import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface BackLinkProps {
  to: string;
  children: ReactNode;
  /** Shown at the other end of the line. */
  action?: ReactNode;
}

/** The line at the top of an inner page, leading back to where it belongs. */
export function BackLink({ to, children, action }: BackLinkProps) {
  return (
    <div className="flex min-h-11 items-center justify-between px-3 pt-2.5 md:px-5 md:pt-3">
      <Link
        to={to}
        className="inline-flex items-center gap-1.5 rounded-[7px] py-1.5 pr-2 pl-1 text-muted hover:text-fg"
      >
        <ArrowLeft className="size-4.5" aria-hidden />
        {children}
      </Link>
      {action}
    </div>
  );
}
