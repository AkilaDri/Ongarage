// Mock written reviews for OnMart shops (the owner app's seed data). Shops have a rating and a count in the shared
// data but no review list yet, so each shop gets a few reviews here, shaped like a garage's reviews.
import type { GarageReview } from '@ongarage/shared';

const DAY = 86400000;
const NAMES = ['නිමල් පෙරේරා', 'ශානිකා ජයසිංහ', 'රුවන් ද සිල්වා', 'දිල්ශාන් ප්‍රනාන්දු', 'ප්‍රියංකා රණසිංහ', 'චමින්ද කුමාර'];
const TEXTS = [
  'කොටස ඉල්ලූ විගසම පිළිතුරු දුන්නා. මිලත් සාධාරණයි.',
  'ඉල්ලූ කොටස හරියටම තිබුණා. ගැලපීම ගැනත් හොඳට කීවා.',
  'කොටස ටිකක් ප්‍රමාද වුණා, නමුත් සේවාව හොඳයි.',
  'තරගකාරී මිලක්. ඊළඟ වතාවෙත් මෙතැනින්ම ගන්නවා.',
];
const REPLIES = ['ස්තූතියි! ඊළඟ වතාවෙත් සේවය කිරීමට බලාපොරොත්තු වෙනවා.', 'ඔබේ අදහසට ස්තූතියි. ප්‍රමාදය ගැන සමාවෙන්න.'];

/** A shop's mock reviews: three or four, newest first, most of them at the shop's rounded rating, a reply on every other one. */
export const shopReviews = (shop: { id: string; rating: number }): GarageReview[] => {
  const seed = [...shop.id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const count = Math.min(4, Math.max(2, Math.round(shop.rating) - 1));
  return Array.from({ length: count }, (_, i) => ({
    id: `${shop.id}-review-${i}`,
    customer: NAMES[(seed + i) % NAMES.length],
    rating: Math.max(3, Math.min(5, Math.round(shop.rating) - (i % 2))),
    text: TEXTS[(seed + i) % TEXTS.length],
    at: Date.now() - (i * 6 + 2) * DAY,
    reply: i % 2 === 0 ? { text: REPLIES[(seed + i) % REPLIES.length], at: Date.now() - (i * 6 + 1) * DAY } : undefined,
  }));
};
