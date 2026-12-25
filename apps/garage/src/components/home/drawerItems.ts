import type { HomeDest } from '../../constants/homeLayout';
import type { DrawerIconName } from './drawerIcons';

/** A menu place. `en` is its English name, used in the accessibility label (`Menu: …`). Keep in step with TILE_INFO in constants/homeLayout.ts. */
export type DrawerItem = { dest: HomeDest; label: string; en: string; icon: DrawerIconName };

/** The daily work, shown as four boxes. */
export const DRAWER_BOXES: DrawerItem[] = [
  { dest: 'sos', label: 'SOS', en: 'SOS requests', icon: 'sos' },
  { dest: 'jobs', label: 'රැකියා', en: 'Jobs and bids', icon: 'jobs' },
  { dest: 'schedule', label: 'කාලසටහන', en: 'Schedule', icon: 'schedule' },
  { dest: 'chat', label: 'පණිවිඩ', en: 'Messages', icon: 'chat' },
];

/** The rest, as short rows. My Shop is only listed while the garage's parts shop is switched on. */
export const DRAWER_ROWS: { heading: string; items: DrawerItem[] }[] = [
  {
    heading: 'ව්‍යාපාරය',
    items: [
      { dest: 'activity', label: 'ආදායම සහ ගෙවීම්', en: 'Income and payments', icon: 'money' },
      { dest: 'offers', label: 'දීමනා සහ පැකේජ', en: 'Offers and packages', icon: 'gift' },
      { dest: 'parts', label: 'OnMart', en: 'OnMart', icon: 'mart' },
      { dest: 'shop', label: 'මගේ වෙළඳසැල', en: 'My Shop', icon: 'shop' },
    ],
  },
  {
    heading: 'ගරාජය',
    items: [
      { dest: 'garage', label: 'පැතිකඩ සහ වේලාවන්', en: 'Garage profile and hours', icon: 'garage' },
      { dest: 'team', label: 'කණ්ඩායම', en: 'Team', icon: 'team' },
      { dest: 'customers', label: 'ගනුදෙනුකරුවන් සහ වාහන', en: 'Customers and vehicles', icon: 'car' },
    ],
  },
];

/** Pinned at the bottom of the menu. */
export const DRAWER_FOOT: DrawerItem[] = [
  { dest: 'help', label: 'උපකාරක සේවා', en: 'Help', icon: 'help' },
  { dest: 'settings', label: 'සැකසුම්', en: 'Settings and preferences', icon: 'settings' },
];
