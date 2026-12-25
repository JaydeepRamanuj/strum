import clsx from 'clsx';

interface SegmentedProps<T extends string> {
  /** Accessible name of the group. */
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { id: T; label: string }[];
  /** The options switch between views of the page, so they are announced as tabs. */
  tabs?: boolean;
}

/** A row of choices of which one is on. */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  tabs = false,
}: SegmentedProps<T>) {
  return (
    <div
      role={tabs ? 'tablist' : 'group'}
      aria-label={label}
      className="inline-flex max-w-full [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-[9px] border border-border bg-surface p-[3px]"
    >
      {options.map((option) => {
        const on = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            onClick={() => onChange(option.id)}
            className={clsx(
              'h-8 rounded-md px-3 font-medium whitespace-nowrap max-[22rem]:px-1.5 max-[22rem]:text-xs',
              on ? 'bg-selected text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
