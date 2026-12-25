import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-7 py-16 text-center text-muted">
      {icon && <div className="mb-2.5 [&_svg]:size-6.5">{icon}</div>}
      <h2 className="text-lg text-fg">{title}</h2>
      {description && <p className="max-w-[44ch] text-balance">{description}</p>}
      {action && <div className="mt-3.5 text-fg">{action}</div>}
    </div>
  );
}
