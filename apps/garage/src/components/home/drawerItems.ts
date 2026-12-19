import type { HomeDest } from '../../constants/homeLayout';

export type DrawerDest = HomeDest | 'home';
/**
 * A menu place. `dest` is null while the place has no screen yet (shown dimmed, "ඉක්මනින්").
 * Live today: home, jobs, schedule, sos, activity, parts, garage (Profile), chat (inbox), shop (My Shop). Keep in step with TILE_INFO in constants/homeLayout.ts.
 */
export type DrawerItem = { id: string; dest: DrawerDest | null; label: string; en: string; emoji: string };

/** A titled block of the menu. `needsPartsShop` shows the group only when the garage's parts shop is switched on in its profile. */
export type DrawerGroup = { id: string; heading: string; items: DrawerItem[]; needsPartsShop?: boolean };

/** The menu, top to bottom. Messages stands alone at the top; every group has 5 items or fewer. */
export const DRAWER_GROUPS: DrawerGroup[] = [
  {
    id: 'talk',
    heading: 'සන්නිවේදනය',
    items: [{ id: 'chat', dest: 'chat', label: 'පණිවිඩ', en: 'Messages', emoji: '💬' }],
  },
  {
    id: 'work',
    heading: 'වැඩ',
    items: [
      { id: 'jobs', dest: 'jobs', label: 'රැකියා සහ ලංසු', en: 'Jobs and bids', emoji: '🏷️' },
      { id: 'sos', dest: 'sos', label: 'SOS ඉල්ලීම්', en: 'SOS requests', emoji: '🚨' },
      { id: 'schedule', dest: 'schedule', label: 'කාලසටහන', en: 'Schedule', emoji: '📅' },
    ],
  },
  {
    id: 'money',
    heading: 'මුදල්',
    items: [
      { id: 'activity', dest: 'activity', label: 'ආදායම සහ ගෙවීම්', en: 'Income and payments', emoji: '💰' },
      { id: 'offers', dest: 'offers', label: 'දීමනා සහ පැකේජ', en: 'Offers and packages', emoji: '🎁' },
    ],
  },
  {
    id: 'mart',
    heading: 'OnMart',
    items: [{ id: 'parts', dest: 'parts', label: 'OnMart', en: 'OnMart', emoji: '📦' }],
  },
  {
    id: 'shop',
    heading: 'මගේ වෙළඳසැල',
    needsPartsShop: true,
    items: [{ id: 'shop', dest: 'shop', label: 'මගේ වෙළඳසැල', en: 'My Shop', emoji: '🏪' }],
  },
  {
    id: 'garage',
    heading: 'ගරාජය',
    items: [
      { id: 'garage', dest: 'garage', label: 'ගරාජ පැතිකඩ සහ වේලාවන්', en: 'Garage profile and hours', emoji: '📍' },
      { id: 'team', dest: 'team', label: 'කණ්ඩායම', en: 'Team', emoji: '👥' },
      { id: 'cust', dest: 'customers', label: 'ගනුදෙනුකරුවන් සහ වාහන', en: 'Customers and vehicles', emoji: '🚗' },
      { id: 'rev', dest: 'reviews', label: 'Reviews සහ මට්ටම', en: 'Reviews and level', emoji: '⭐' },
    ],
  },
  {
    id: 'help',
    heading: 'උදව් සහ සැකසුම්',
    items: [
      { id: 'help', dest: 'help', label: 'උපකාරක සේවා', en: 'Help', emoji: '❓' },
      { id: 'settings', dest: 'settings', label: 'සැකසුම් සහ මනාපයන්', en: 'Settings and preferences', emoji: '⚙️' },
    ],
  },
];

/** Every menu place, flat (for search and for the recent list). */
export const DRAWER_ITEMS: DrawerItem[] = DRAWER_GROUPS.flatMap((g) => g.items);
