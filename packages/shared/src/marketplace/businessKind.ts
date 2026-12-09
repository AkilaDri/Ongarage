import type { Garage, ShopListing } from '../types';

/**
 * What kind of business a profile is. One business has one identity, even when it has two storefronts: a garage that also sells parts is the same
 * business in Home (as a garage) and in OnMart (as a shop), and each profile links to the other.
 * - `parts-shop`: only sells parts (OnMart only).
 * - `garage`: only repairs vehicles (never listed in OnMart).
 * - `garage-parts`: repairs vehicles and sells parts (listed in both).
 */
export type BusinessKind = 'parts-shop' | 'garage' | 'garage-parts';

export const businessKindOfShop = (shop: Pick<ShopListing, 'garageId'>): BusinessKind => (shop.garageId ? 'garage-parts' : 'parts-shop');
export const businessKindOfGarage = (garage: Pick<Garage, 'partsShopId'>): BusinessKind => (garage.partsShopId ? 'garage-parts' : 'garage');

/** The short tag shown beside a name, the same on every card and profile. */
export const BUSINESS_TAG: Record<BusinessKind, { label: string; icon: string }> = {
  'parts-shop': { label: 'Parts shop', icon: 'box' },
  garage: { label: 'Garage', icon: 'wrench' },
  'garage-parts': { label: 'Garage · Parts', icon: 'both' },
};

/** What the kind means for the owner, in one line on the profile (where the parts are collected, whether it repairs). */
export const businessMeaning = (kind: BusinessKind): string =>
  kind === 'garage-parts' ? 'ගරාජයක් වන අතර කොටස්ද විකුණයි — කොටස් ලබාගන්නේ වැඩපොළෙන්' : kind === 'parts-shop' ? 'කොටස් පමණක් විකුණන වෙළඳසැලකි — අලුත්වැඩියා සේවාවක් නැත' : 'අලුත්වැඩියා පමණක් — කොටස් විකුණන්නේ නැත';
