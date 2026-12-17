import type { HomeDest } from '../../constants/homeLayout';

export type DrawerDest = HomeDest | 'home';
/** A menu place. `dest` is null while the place has no screen yet (shown dimmed, "ඉක්මනින්"). */
export type DrawerItem = { id: string; dest: DrawerDest | null; label: string; en: string; emoji: string };

/** The mock-up's menu order (garage-bento-app.html SCREENS). */
export const DRAWER_ITEMS: DrawerItem[] = [
  { id: 'home', dest: 'home', label: 'මුල් පිටුව', en: 'Home', emoji: '🏠' },
  { id: 'jobs', dest: 'jobs', label: 'රැකියා සහ ලංසු', en: 'Jobs and bids', emoji: '🏷️' },
  { id: 'schedule', dest: 'schedule', label: 'කාලසටහන', en: 'Schedule', emoji: '📅' },
  { id: 'sos', dest: 'sos', label: 'SOS ඉල්ලීම්', en: 'SOS requests', emoji: '🚨' },
  { id: 'team', dest: null, label: 'කණ්ඩායම', en: 'Team', emoji: '👥' },
  { id: 'cust', dest: null, label: 'ගනුදෙනුකරුවන් සහ වාහන', en: 'Customers and vehicles', emoji: '🚗' },
  { id: 'activity', dest: 'activity', label: 'ආදායම සහ ගෙවීම්', en: 'Income and payments', emoji: '💰' },
  { id: 'parts', dest: 'parts', label: 'OnMart', en: 'OnMart', emoji: '📦' },
  { id: 'rev', dest: null, label: 'Reviews සහ මට්ටම', en: 'Reviews and level', emoji: '⭐' },
  { id: 'offers', dest: null, label: 'දීමනා සහ පැකේජ', en: 'Offers and packages', emoji: '🎁' },
  { id: 'garage', dest: 'garage', label: 'ගරාජ පැතිකඩ සහ වේලාවන්', en: 'Garage profile and hours', emoji: '📍' },
  { id: 'chat', dest: 'chat', label: 'පණිවිඩ', en: 'Messages', emoji: '💬' },
  { id: 'help', dest: null, label: 'උපකාරක සේවා', en: 'Help', emoji: '❓' },
];
export const SETTINGS_ITEM: DrawerItem = { id: 'settings', dest: null, label: 'සැකසුම් සහ මනාපයන්', en: 'Settings and preferences', emoji: '⚙️' };
