import clsx from 'clsx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Accessible name — required because the button has no visible text. */
  label: string;
  icon: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = { sm: 'size-8.5', md: 'size-9.5', lg: 'size-11' };

export function IconButton({
  label,
  icon,
  size = 'md',
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-fg',
        'disabled:pointer-events-none disabled:opacity-45',
        sizes[size],
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  );
}
