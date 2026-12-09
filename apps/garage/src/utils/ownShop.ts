import { type ShopListing } from '@ongarage/shared';

/**
 * A garage that sells parts is also a shop in OnMart, but when it shops there itself its own listing is left out of what it searches and of who answers
 * its requests (it would only be buying from itself). The garage's own profile sets this; the match is by the garage link, or by the name until the
 * ids are shared with a backend.
 */
let own: { id: string; name: string } | null = null;

export const setOwnBusiness = (b: { id: string; name: string } | null) => {
  own = b;
};

export const withoutOwnShop = <T extends Pick<ShopListing, 'garageId' | 'name'>>(shops: T[]): T[] =>
  own ? shops.filter((s) => !(s.garageId && (s.garageId === own!.id || s.name === own!.name))) : shops;
