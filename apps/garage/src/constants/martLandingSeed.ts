import type { ShopListing } from '@ongarage/shared';

/** Demo: the shops this garage bought from before, with the last part bought at each (a backend would serve these). */
const BOUGHT: { part: string; date: string }[] = [
  { part: 'Brake pads · Toyota Axio', date: 'දෙසැ 12' },
  { part: 'Oil filter', date: 'දෙසැ 08' },
  { part: 'Battery 45Ah', date: 'නොවැ 29' },
  { part: 'Air filter', date: 'නොවැ 21' },
];

export const boughtBefore = (all: ShopListing[]): { shops: ShopListing[]; notes: Record<string, string> } => {
  const shops = all.slice(0, BOUGHT.length);
  const notes: Record<string, string> = {};
  shops.forEach((s, i) => (notes[s.id] = `${BOUGHT[i].part} · ${BOUGHT[i].date}`));
  return { shops, notes };
};
