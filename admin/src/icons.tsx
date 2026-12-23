import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
type IconName = 'activity' | 'arrow-right' | 'arrow-up-right' | 'bell' | 'check' | 'chevron-down' | 'chevron-left' | 'chevron-right' | 'help' | 'clock' | 'download' | 'more' | 'filter' | 'leaf' | 'logout' | 'map-pin' | 'menu' | 'search' | 'shield' | 'bag' | 'sliders' | 'store' | 'users' | 'close' | 'plus';

const paths: Record<IconName, string> = {
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  'arrow-right': 'M5 12h14m-7-7 7 7-7 7',
  'arrow-up-right': 'M7 17 17 7M7 7h10v10',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
  check: 'm5 12 4 4L19 6',
  'chevron-down': 'm6 9 6 6 6-6',
  'chevron-left': 'm15 18-6-6 6-6',
  'chevron-right': 'm9 18 6-6-6-6',
  help: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3m.1 4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  clock: 'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5 5 5-5m-5 5V3',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  filter: 'M4 7h16M7 12h10m-7 5h4',
  leaf: 'M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-6 10-16ZM5 20c2-5 6-8 11-10',
  logout: 'M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7',
  'map-pin': 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  search: 'm20 20-4.3-4.3M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
  shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-11 2 2 4-4',
  bag: 'M6 7h12l1 14H5L6 7Zm3 0a3 3 0 0 1 6 0',
  sliders: 'M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4',
  store: 'M3 10h18l-2-7H5l-2 7Zm1 0v11h16V10M9 21v-7h6v7m-11-9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0',
  users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10 10v-2a4 4 0 0 0-3-3.87m-1-11.93a4 4 0 0 1 0 7.75',
  close: 'm18 6-12 12M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
};

function makeIcon(name: IconName) {
  return function Icon({ size = 20, ...props }: IconProps) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]} /></svg>;
  };
}

export const Activity = makeIcon('activity');
export const ArrowRight = makeIcon('arrow-right');
export const ArrowUpRight = makeIcon('arrow-up-right');
export const Bell = makeIcon('bell');
export const Check = makeIcon('check');
export const ChevronDown = makeIcon('chevron-down');
export const ChevronLeft = makeIcon('chevron-left');
export const ChevronRight = makeIcon('chevron-right');
export const CircleHelp = makeIcon('help');
export const Clock3 = makeIcon('clock');
export const Download = makeIcon('download');
export const Ellipsis = makeIcon('more');
export const Filter = makeIcon('filter');
export const Leaf = makeIcon('leaf');
export const LogOut = makeIcon('logout');
export const Menu = makeIcon('menu');
export const Plus = makeIcon('plus');
export const Search = makeIcon('search');
export const ShieldCheck = makeIcon('shield');
export const ShoppingBag = makeIcon('bag');
export const SlidersHorizontal = makeIcon('sliders');
export const Store = makeIcon('store');
export const Users = makeIcon('users');
export const X = makeIcon('close');
