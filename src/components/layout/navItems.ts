import { Compass, House, Library, Radio, Search, TrendingUp, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Pages that belong to this one, so it stays marked on them. */
  also?: string[];
}

const HOME: NavItem = { to: '/', label: 'Home', icon: House };
const SEARCH: NavItem = { to: '/search', label: 'Search', icon: Search };
const DISCOVER: NavItem = { to: '/discover', label: 'Discover', icon: Compass };
const ROOMS: NavItem = { to: '/rooms', label: 'Rooms', icon: Radio };
const TRENDING: NavItem = { to: '/trending', label: 'Trending', icon: TrendingUp };
const LIBRARY: NavItem = {
  to: '/library',
  label: 'Library',
  icon: Library,
  also: ['/playlist', '/folder', '/upload'],
};

/** The sidebar has a search box of its own. */
export const SIDEBAR_ITEMS = [HOME, DISCOVER, ROOMS, TRENDING, LIBRARY];
/** Phones reach Trending from Home. */
export const TAB_ITEMS = [HOME, SEARCH, DISCOVER, ROOMS, LIBRARY];

export function isActive(item: NavItem, pathname: string): boolean {
  if (item.to === '/') return pathname === '/';
  return [item.to, ...(item.also ?? [])].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}
