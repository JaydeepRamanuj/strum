import clsx from 'clsx';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isWideScreen } from '@/lib/mediaQuery';
import { IconButton } from './IconButton';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Stacks the footer's buttons on phones, for long labels. */
  stackFooter?: boolean;
}

/** A dialog: a sheet from the bottom on phones, a centred window on wider screens. */
export function Modal({ open, onClose, title, children, footer, stackFooter }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    const dialog = dialogRef.current;
    if (!dialog?.contains(before)) {
      // Not on phones, where it would bring up the keyboard over the sheet.
      const field =
        isWideScreen() && dialog?.querySelector<HTMLElement>('input:not([type=file]), textarea');
      (field || dialog)?.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (before instanceof HTMLElement && before.isConnected)
        before.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} aria-hidden />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[88dvh] w-full animate-sheet flex-col rounded-t-2xl border border-border bg-surface shadow-pop outline-none md:max-w-[460px] md:animate-none md:rounded-[14px]"
      >
        <div className="flex items-center justify-between gap-3 pt-3 pr-2 pb-1.5 pl-4.5">
          <h2 id={titleId} className="min-w-0 text-[1.0625rem] break-words">
            {title}
          </h2>
          <IconButton label="Close" icon={<X className="size-4.5" />} onClick={onClose} />
        </div>
        <div className="min-h-0 overflow-y-auto px-4.5 pt-1.5 pb-4.5">{children}</div>
        {footer && (
          <div
            className={clsx(
              'flex justify-end gap-2 border-t border-border px-4.5 pt-3 pb-[calc(0.875rem+env(safe-area-inset-bottom))]',
              stackFooter && 'flex-col-reverse md:flex-row md:flex-wrap',
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
