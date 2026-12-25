/** Grid of playlist, folder and artist cards; as many columns as fit the page. */
export const cardGridClass =
  'grid grid-cols-[repeat(auto-fill,minmax(8.875rem,1fr))] gap-x-3.5 gap-y-5 px-4 md:px-6 @min-[41rem]/main:grid-cols-[repeat(auto-fill,minmax(9.75rem,1fr))] @min-[41rem]/main:gap-x-4.5 @min-[41rem]/main:gap-y-6';

/** The button in a card's corner. With a mouse it shows on hover; the card needs `group/card`. */
export const cardButtonClass =
  'absolute! top-1.5 right-1.5 bg-bg/80 text-fg! hover:bg-bg! [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/card:opacity-100 [@media(hover:hover)]:group-hover/card:opacity-100';
