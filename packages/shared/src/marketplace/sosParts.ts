// A part needed during an SOS repair: one list and one price source for the owner and garage apps. The price shown before a shop
// is chosen is the OnMart reference (OEM); once ordered it is the shop's price plus delivery. Who pays follows who orders: an
// owner who orders pays the shop, and a part the technician brings goes into the SOS bill.

import { MART_SHOPS, availabilityAt, shopsNear } from '../constants/martShops';
import type { LatLng, PartType, ShopListing } from '../types';
import { partMarketPrice } from './partPrices';

const PART_FOR_BREAKDOWN: Record<string, string> = {
  mechanical: 'Spark plugs (set)',
  battery: 'Battery 12V 45Ah',
  tire: 'Tyre (tubeless)',
  fuel: 'Fuel filter',
  overheating: 'Radiator hose',
  accident: 'Headlight',
};
export const DEFAULT_SOS_PART = 'Brake pads (front)';

export const sosPartFor = (breakdown: string | null | undefined): string => (breakdown && PART_FOR_BREAKDOWN[breakdown]) || DEFAULT_SOS_PART;

export const sosPartPrice = (name: string): number => partMarketPrice(name, 'OEM');

export type SosPartMode = 'delivery' | 'pickup';

export type SosPartOrder = { shopId: string; shopName: string; mode: SosPartMode; unit: number; fee: number; total: number; etaMin: number; partType?: PartType };

/** Minutes until the part is in the technician's hands: preparing it, then the road. */
export const sosPartEta = (mode: SosPartMode, km: number) => (mode === 'delivery' ? 10 + Math.round(km * 3.5) : 5 + Math.round(km * 6));

/** The delivery charge: a courier by distance, the shop's own driver a flat fee, the counter nothing. */
export const sosPartFee = (mode: SosPartMode, shop: ShopListing) => (mode === 'pickup' ? 0 : shop.courier ? Math.round((250 + shop.distanceKm * 80) / 50) * 50 : 200);

/** A shop further than this is no use to a roadside repair that is waiting. */
export const SOS_PART_MAX_MINUTES = 60;

/** The shop's cheapest new part (Genuine or OEM); a reconditioned one only when it has no new one. */
const sosPartLine = (shopId: string, name: string) =>
  [availabilityAt(shopId, name, 'OEM'), availabilityAt(shopId, name, 'Genuine')].flatMap((l) => (l ? [l] : [])).sort((a, b) => a.price - b.price)[0] ?? availabilityAt(shopId, name);

/** The open shops within reach that show the part in stock: new parts before reconditioned ones, then the quickest. */
export const sosPartShops = (coords: LatLng, name: string, mode: SosPartMode = 'delivery') =>
  shopsNear(coords, MART_SHOPS)
    .filter((shop) => shop.isOpen && (mode === 'delivery' ? shop.courier || shop.ownDelivery : shop.counterPickup))
    .flatMap((shop) => {
      const etaMin = sosPartEta(mode, shop.distanceKm);
      const line = etaMin <= SOS_PART_MAX_MINUTES ? sosPartLine(shop.id, name) : undefined;
      if (!line) return [];
      const fee = sosPartFee(mode, shop);
      const order: SosPartOrder = { shopId: shop.id, shopName: shop.name, mode, unit: line.price, fee, total: line.price + fee, etaMin, partType: line.partType };
      return [{ shop, line, order }];
    })
    .sort((a, b) => Number(a.order.partType === 'Recon') - Number(b.order.partType === 'Recon') || a.order.etaMin - b.order.etaMin);
