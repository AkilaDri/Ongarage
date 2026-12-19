// How OnMart groups a shop's stock lines into categories. The words and the names are shared (marketplace/martShared.ts);
// the look of each category's tile (its tint) is the garage app's.
import { STOCK_CATEGORIES, STOCK_OTHER, stockCategoryIdOf, stockSubOf } from '@ongarage/shared';

const TINT: Record<string, string> = {
  brakes: '#fde2e0',
  battery: '#dff5e6',
  oil: '#fdf0d2',
  electrical: '#fff2c6',
  ac: '#dff0fb',
  engine: '#e8e4f7',
  suspension: '#e6ecf3',
  lights: '#fff7d6',
  hybrid: '#d9f3ea',
};

/** The part categories of OnMart's filter bar, with the look of each tile. */
export const CATEGORIES: { id: string; emoji: string; name: string; tint: string; match: RegExp }[] = STOCK_CATEGORIES.map((c) => ({ ...c, tint: TINT[c.id] }));
export const OTHER = { ...STOCK_OTHER, tint: '#e8eef6' };
export const categoryOf = (name: string) => CATEGORIES.find((c) => c.id === stockCategoryIdOf(name)) ?? OTHER;

/** A line's sub-category: its part name without the position / size detail ("Brake pads (front)" -> "Brake pads"). */
export const subOf = stockSubOf;
