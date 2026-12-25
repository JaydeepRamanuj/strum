import { create } from 'zustand';

interface QuickSearchState {
  open: boolean;
  show: () => void;
  hide: () => void;
}

/** Whether quick search (⌘K) is open. */
export const useQuickSearch = create<QuickSearchState>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));
