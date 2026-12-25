/** Whether the sidebar layout is shown (Tailwind's `md`). */
export const isWideScreen = (): boolean =>
  window.matchMedia?.('(min-width: 48rem)').matches ?? false;
