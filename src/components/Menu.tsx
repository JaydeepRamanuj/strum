import clsx from 'clsx';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Popover } from './Popover';

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** For a menu that sets one of several values: whether this is the current one. */
  checked?: boolean;
  /** Draws a line above this item. */
  separated?: boolean;
}

interface MenuProps {
  /** Renders the trigger; call `toggle` on click. */
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  items: MenuItem[];
  align?: 'start' | 'end';
  /** What the menu is about, shown above the items (e.g. a song's cover and title). */
  header?: ReactNode;
  className?: string;
}

/** Actions behind a button. Arrow keys move, Enter chooses, Escape or a click outside closes. */
export function Menu({ trigger, items, align = 'end', header, className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const buttons = () => [
    ...(listRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []),
  ];
  const close = () => {
    setOpen(false);
    rootRef.current?.querySelector('button')?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return;
    const all = buttons();
    const current = all.find((b) => b.matches('[aria-checked=true]'));
    (current ?? all[0])?.focus({ preventScroll: true });
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    const all = buttons();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      all[(to + all.length) % all.length]?.focus();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      close();
    }
    // The page's shortcuts (space, arrows) belong to the player; not while a menu is open.
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
  };

  return (
    <div ref={rootRef} className={className ?? 'inline-flex'}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <Popover anchor={rootRef} align={align} onClose={close}>
          {header && (
            <div className="mb-1.5 max-w-full border-b border-border px-3 pt-2 pb-3 md:max-w-72 md:px-2 md:pt-1.5 md:pb-2.5">
              {header}
            </div>
          )}
          <ul ref={listRef} role="menu" onKeyDown={onKeyDown}>
            {items.map((item) => (
              <li
                key={item.label}
                role="none"
                className={clsx(item.separated && 'mt-1.5 border-t border-border pt-1.5')}
              >
                <button
                  type="button"
                  role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
                  aria-checked={item.checked}
                  disabled={item.disabled}
                  onClick={() => {
                    close();
                    item.onSelect();
                  }}
                  className={clsx(
                    'flex min-h-11.5 w-full items-center gap-3 rounded-lg px-3 text-left whitespace-nowrap outline-none hover:bg-hover focus-visible:bg-hover disabled:opacity-45 md:min-h-9 md:rounded-[7px] md:px-2.5',
                    item.danger && 'text-danger',
                  )}
                >
                  {item.icon && (
                    <span className={clsx('[&_svg]:size-4', !item.danger && 'text-muted')}>
                      {item.icon}
                    </span>
                  )}
                  {item.label}
                  {item.checked && <Check className="ml-auto size-4 text-accent" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        </Popover>
      )}
    </div>
  );
}
