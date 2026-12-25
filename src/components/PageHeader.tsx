import type { ReactNode } from 'react';
import { ProfileMenu } from '@/features/auth/ProfileMenu';

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

/** Page title. Phones have no sidebar, so there the account menu sits here. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-x-2.5 gap-y-3.5 px-4 pt-4.5 pb-3.5 md:flex-nowrap md:px-6 md:pt-6 md:pb-4">
      <div className="min-w-0 flex-1">
        <h1 className="text-[1.6875rem] leading-tight break-words">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions && (
        <div className="order-3 flex w-full gap-2 md:order-none md:w-auto">{actions}</div>
      )}
      <div className="md:hidden">
        <ProfileMenu />
      </div>
    </header>
  );
}
