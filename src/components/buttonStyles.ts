import clsx from 'clsx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variants: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-accent text-accent-fg hover:brightness-108',
  secondary: 'border-border text-fg hover:bg-hover',
  ghost: 'border-transparent text-fg hover:bg-hover',
  danger: 'border-border text-danger hover:bg-hover',
};

const sizes = { sm: 'h-8.5 rounded-[7px] px-3', md: 'h-9.5 rounded-lg px-3.5' };

/** Shared look, also for links that should look like a button. */
export const buttonClass = (variant: ButtonVariant = 'primary', size: 'sm' | 'md' = 'md') =>
  clsx(
    'inline-flex shrink-0 items-center justify-center gap-2 border text-sm font-medium whitespace-nowrap',
    'active:translate-y-px disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
    sizes[size],
    variants[variant],
  );
