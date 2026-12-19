import { GarageLineIcon, HomeLineIcon, JobsLineIcon, ProfileLineIcon, ShopLineIcon, type NavItem } from '@ongarage/shared';

export type TabId = 'home' | 'jobs' | 'schedule' | 'activity' | 'parts' | 'garage' | 'shop' | 'team' | 'customers' | 'reviews' | 'offers' | 'help' | 'settings';

// Same tab bar as the owner app: English labels and two-tone icons (components/NavIcons).
export const GARAGE_TABS: NavItem<TabId>[] = [
  // Home (the Bento tiles and the menu) is where the garage lands; every other place is one tap away from it, and the menu on its photo reaches all of them.
  { id: 'home', label: 'Home', icon: HomeLineIcon },
  { id: 'jobs', label: 'Jobs', icon: JobsLineIcon },
  { id: 'schedule', label: 'Garage', icon: GarageLineIcon },
  // Activity (every transaction) has no bottom tab now: the menu and the Home tiles open it.
  // OnMart (formerly Parts) sits right before Profile: parts are ordered for a booked job and the whole marketplace is here.
  { id: 'parts', label: 'OnMart', icon: ShopLineIcon },
  { id: 'garage', label: 'Profile', icon: ProfileLineIcon },
];
