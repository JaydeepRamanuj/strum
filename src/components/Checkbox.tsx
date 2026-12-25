import clsx from 'clsx';
import { Check } from 'lucide-react';

/** The box of a selectable row. The row itself is the control. */
export function Checkbox({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx(
        'grid size-5 shrink-0 place-items-center rounded-md border-[1.5px]',
        checked ? 'border-accent bg-accent text-accent-fg' : 'border-muted',
        className,
      )}
    >
      {checked && <Check className="size-3.5" strokeWidth={3} />}
    </span>
  );
}
