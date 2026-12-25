import { useId, type ReactNode } from 'react';

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/** One part of Settings: what it is on the left, the controls on the right. Stacked on phones. */
export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="grid gap-3.5 border-t border-border px-4 py-5.5 md:px-6 @min-[41rem]/main:grid-cols-[14.5rem_minmax(0,40rem)] @min-[41rem]/main:gap-10 @min-[41rem]/main:py-6.5"
    >
      <div>
        <h2 id={id} className="text-[1.0625rem]">
          {title}
        </h2>
        {description && <p className="mt-1.5 max-w-[46ch] text-pretty text-muted">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
