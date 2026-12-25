import type { ReactNode } from 'react';

interface SectionHeadingProps {
  id?: string;
  children: ReactNode;
  /** Shown at the end of the line, e.g. a "See all" link. */
  action?: ReactNode;
}

/** The quiet heading above a list. */
export function SectionHeading({ id, children, action }: SectionHeadingProps) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-4 pt-5.5 pb-2 md:px-6">
      <h2
        id={id}
        className="flex items-center gap-2 text-sm font-medium tracking-normal text-muted"
      >
        {children}
      </h2>
      {action}
    </div>
  );
}
