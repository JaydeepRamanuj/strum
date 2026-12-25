import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useToastStore, type ToastKind } from './toastStore';

const icons: Record<ToastKind, typeof Info> = {
  info: Info,
  success: CircleCheck,
  error: CircleAlert,
};

/** Renders active toasts. Mount once near the root. */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(var(--spacing-mini)+var(--spacing-tabbar)+env(safe-area-inset-bottom)+0.75rem)] z-[60] flex flex-col items-center gap-2 md:bottom-[calc(var(--spacing-player)+1rem)]"
    >
      {toasts.map((t) => {
        const Icon = icons[t.kind];
        return (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex max-w-md animate-rise items-center gap-2.5 rounded-[10px] bg-fg py-1 pr-1 pl-3.5 text-bg shadow-pop"
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <p className="min-w-0 flex-1 py-1.5">{t.message}</p>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
                className="ml-1 font-medium whitespace-nowrap underline underline-offset-4"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismiss(t.id)}
              className="grid size-8 shrink-0 place-items-center opacity-70 hover:opacity-100"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
