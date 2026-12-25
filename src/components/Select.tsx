import clsx from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Popover } from './Popover';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface SelectProps<T extends string | number> {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  /** Accessible name, since the trigger shows only the current option. */
  label: string;
  className?: string;
}

/**
 * Dropdown drawn by the app (not the browser's native list), so it follows the palette.
 * Keyboard: ↑/↓ move, Enter/Space choose, Home/End jump, Escape or Tab closes.
 */
export function Select<T extends string | number>({
  value,
  onChange,
  options,
  label,
  className,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  // Move keyboard focus into the list when it opens.
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  const openList = () => {
    setActive(selectedIndex);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    rootRef.current?.querySelector('button')?.focus({ preventScroll: true });
  };

  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    close();
  };

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openList();
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    // Arrow keys and space are also player shortcuts: not from here.
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
    const last = options.length - 1;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActive(0);
        break;
      case 'End':
        e.preventDefault();
        setActive(last);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(active);
        break;
      case 'Tab':
        e.preventDefault();
        close();
        break;
    }
  };

  return (
    <div ref={rootRef} className={clsx('inline-block min-w-0', className)}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onTriggerKey}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-[9px] border border-border bg-surface pr-2.5 pl-3 text-left whitespace-nowrap hover:border-fg/30"
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
      </button>

      {open && (
        <Popover anchor={rootRef} align="start" matchWidth onClose={close}>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={`${listId}-${active}`}
            onKeyDown={onListKey}
            className="outline-none"
          >
            {options.map((option, i) => (
              <li
                key={String(option.value)}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={option.value === value}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={clsx(
                  'flex min-h-11.5 items-center justify-between gap-4 rounded-lg px-3 whitespace-nowrap md:min-h-9 md:rounded-[7px] md:px-2.5',
                  i === active && 'bg-hover',
                )}
              >
                {option.label}
                {option.value === value && (
                  <Check className="size-4 shrink-0 text-accent" aria-hidden />
                )}
              </li>
            ))}
          </ul>
        </Popover>
      )}
    </div>
  );
}
