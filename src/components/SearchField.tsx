import clsx from 'clsx';
import { Search } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';

interface SearchFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value' | 'size'
> {
  /** Accessible name. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The main field of the Search page. */
  large?: boolean;
}

export function SearchField({
  label,
  value,
  onChange,
  large = false,
  className,
  ...props
}: SearchFieldProps) {
  return (
    <label
      className={clsx(
        'flex min-w-0 items-center gap-2.5 rounded-[9px] border border-border bg-surface px-3 text-muted focus-within:border-accent',
        large ? 'h-11.5 text-[0.9375rem]' : 'h-10 text-sm',
        className,
      )}
    >
      <Search className="size-4 shrink-0" aria-hidden />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        className="h-full min-w-0 flex-1 appearance-none bg-transparent text-fg outline-none"
        {...props}
      />
    </label>
  );
}
