import clsx from 'clsx';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

interface PopoverProps {
  /** The button it belongs to. */
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  align?: 'start' | 'end';
  /** At least as wide as the anchor (a select's list). */
  matchWidth?: boolean;
  children: ReactNode;
}

const GAP = 5;
const MARGIN = 8;

/**
 * The surface of menus and select lists: next to its button on wide screens (above it when there is no
 * room below), a sheet from the bottom on phones. Drawn at the end of the page so that nothing clips it.
 */
export function Popover({ anchor, onClose, align = 'end', matchWidth, children }: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties>({ visibility: 'hidden' });

  useEffect(() => {
    // Capture: Escape closes this, not also the dialog it may be in.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  });

  useLayoutEffect(() => {
    const position = () => {
      const panel = panelRef.current;
      const button = anchor.current?.getBoundingClientRect();
      if (!panel || !button) return;
      const width = Math.max(panel.offsetWidth, matchWidth ? button.width : 0);
      const wanted = align === 'end' ? button.right - width : button.left;
      const left = Math.max(MARGIN, Math.min(wanted, window.innerWidth - width - MARGIN));
      const below = button.bottom + GAP;
      const fits = below + panel.offsetHeight <= window.innerHeight - MARGIN;
      const top = fits ? below : Math.max(MARGIN, button.top - panel.offsetHeight - GAP);
      setPlace({
        '--x': `${left}px`,
        '--y': `${top}px`,
        '--w': matchWidth ? `${button.width}px` : undefined,
      } as CSSProperties);
    };
    position();
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [anchor, align, matchWidth]);

  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <div
        className="absolute inset-0 bg-black/50 md:bg-transparent"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        style={place}
        className={clsx(
          'absolute inset-x-0 bottom-0 max-h-[86%] animate-sheet overflow-y-auto rounded-t-2xl border border-border bg-surface p-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-pop',
          'md:inset-x-auto md:top-(--y) md:bottom-auto md:left-(--x) md:min-w-(--w,13.5rem) md:animate-none md:rounded-[11px] md:p-1.5',
          // A menu shows all its items if they fit; a list to choose from stays short.
          matchWidth ? 'md:max-h-[min(24rem,80vh)]' : 'md:max-h-[calc(100vh-1rem)]',
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
