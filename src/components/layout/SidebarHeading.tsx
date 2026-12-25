import type { ReactNode } from 'react';

export function SidebarHeading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="px-2.5 pt-4 pb-1.5 text-xs font-medium tracking-normal text-muted">
      {children}
    </h2>
  );
}
