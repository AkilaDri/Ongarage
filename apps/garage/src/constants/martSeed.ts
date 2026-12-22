import { martShop, warrantyEnd, type JobPartsRef, type PartBrief, type PartEnquiry, type PartsShop, type ShopOffer } from '@ongarage/shared';
import type { MartEnquiry, MartPurchase, PurchaseStage } from '../context/MartContext';

/**
 * Demo data for the garage's OnMart: requests (received / pending / expired) and orders (current / completed / ended). Times are relative to
 * when the app starts, so the "time left" chips always read like "දින 1 ක් පැය 23". Only existing directory shops are used.
 */
const MIN = 60000;
const HOUR = 3600000;
const DAY = 86400000;
const T = Date.now();
const COORDS = { latitude: 6.0329, longitude: 80.2168 };
const PREMIO = { name: 'Premio', plate: 'CAD-8821', type: 'Sedan', make: 'Toyota', model: 'Premio', year: 2012, chassisNo: 'JMBF05090D6226789', engineNo: '3AZFE-2235601' };
const ALTO = { name: 'Alto', plate: 'WP KA-4410', type: 'Hatchback', make: 'Suzuki', model: 'Alto', year: 2016 };

const shopOf = (id: string): PartsShop => {
  const s = martShop(id)!;
  return { id: s.id, name: s.name, rating: s.rating, ratingCount: s.ratingCount, distanceKm: s.distanceKm, phone: s.phone, address: s.address };
};
const near = (id: string, km: number): PartsShop => ({ ...shopOf(id), distanceKm: km });

const brief = (id: string, name: string, vehicle: PartBrief['vehicle'], partType: PartBrief['partType'] = 'OEM', qty = 1): PartBrief => ({ id, name, qty, partType, vehicle });

const enquiry = (id: string, b: PartBrief, status: PartEnquiry['status'], createdAt: number, quoteUntil: number, jobRef?: JobPartsRef): PartEnquiry => ({
  id, buyer: { name: 'Speed Works Garage' }, briefs: [b], audience: 'shops', ring: 'nearby', coords: COORDS, jobRef, createdAt, quoteUntil, status,
});
const wrap = (e: PartEnquiry, askedShopIds: string[], seenBy?: Record<string, number>): MartEnquiry => ({ enquiry: e, askedShopIds, searching: false, seenBy });

const offer = (id: string, enquiryId: string, b: PartBrief, shop: PartsShop, at: number, o: Partial<ShopOffer> & { unitPrice: number }): ShopOffer => ({
  id, enquiryId, briefId: b.id, shop, reply: 'have', available: true, partType: b.partType === 'GarageChoice' ? 'OEM' : b.partType, qty: b.qty,
  total: o.unitPrice * b.qty, fitmentConfirmed: true, warrantyMonths: 3, readyInMin: 20, holdHours: 24, at, ...o,
});

// ---------- Requests ----------
const brakeB = brief('b-brake', 'Brake pads (front)', PREMIO);
const brakeE = enquiry('seed-e1', brakeB, 'open', T - 25 * MIN, T + DAY + 23 * HOUR);
const clutchB = brief('b-clutch', 'Clutch plate (Alto)', ALTO, 'Recon');
const clutchE = enquiry('seed-e2', clutchB, 'open', T - 2 * HOUR, T + 3 * DAY + 4 * HOUR);
const oilB = brief('b-oil', 'Engine oil 4L', ALTO, 'OEM');
const oilE = enquiry('seed-e3', oilB, 'open', T - 40 * MIN, T + DAY + 6 * HOUR + 15 * MIN);
const wiperB = brief('b-wiper', 'Wiper blades', PREMIO, 'OEM', 2);
const wiperE = enquiry('seed-e4', wiperB, 'open', T - 15 * MIN, T + 5 * HOUR + 30 * MIN);
const gasketB = brief('b-gasket', 'Head gasket', ALTO, 'Recon');
const gasketE = enquiry('seed-e5', gasketB, 'open', T - 4 * DAY, T - 2 * HOUR);

const brakeOffers: ShopOffer[] = [
  offer('seed-o1', 'seed-e1', brakeB, near('ps1', 0.1), T - 20 * MIN, { brand: 'Bendix', unitPrice: 5850, wasUnitPrice: 6880, dealPercent: 15, warrantyMonths: 6, readyInMin: 10, delivery: { fee: 0, etaMin: 45 }, note: 'Premio 260 / 3AZ — chassis number checked.' }),
  offer('seed-o2', 'seed-e1', brakeB, near('ps3', 1.6), T - 15 * MIN, { brand: 'Nissin', unitPrice: 5400, warrantyMonths: 3, readyInMin: 30, fitmentConfirmed: false, delivery: { fee: 350, etaMin: 90 } }),
  offer('seed-o3', 'seed-e1', brakeB, near('ps2', 2.4), T - 10 * MIN, { brand: 'Akebono', unitPrice: 6200, warrantyMonths: 6, readyInMin: 20, holdHours: 48 }),
];
const clutchOffers: ShopOffer[] = [
  offer('seed-o4', 'seed-e2', clutchB, near('ps3', 1.6), T - 90 * MIN, { brand: 'Exedy', unitPrice: 7900, warrantyMonths: 3, readyInMin: 25, delivery: { fee: 400, etaMin: 120 } }),
  offer('seed-o5', 'seed-e2', clutchB, near('ps2', 2.4), T - 60 * MIN, { brand: 'Valeo', unitPrice: 8600, warrantyMonths: 6, readyInMin: 15, fitmentConfirmed: false }),
];

// ---------- Orders ----------
type Seed = { id: string; e: string; b: PartBrief; shop: string; price: number; stage: PurchaseStage; ageMin: number; code: string; brand?: string; warranty?: number; jobRef?: JobPartsRef; delivery?: boolean; amount?: number; returnReason?: string; rating?: number };
const JOB: JobPartsRef = { bookingId: 'bk-seed-1', lineId: 'ln-seed-1', garage: { id: 'g-own', name: 'Speed Works Garage' }, recommendedShopIds: ['ps1'] };
const FULL = { ps1: 0.1, ps2: 2.4, ps3: 1.6, ps4: 4.2 } as Record<string, number>;

const order = (s: Seed): { m: MartPurchase; o: ShopOffer; e: MartEnquiry } => {
  const created = T - s.ageMin * MIN;
  const shop = near(s.shop, FULL[s.shop] ?? 3);
  const o = offer(`seed-of-${s.id}`, s.e, s.b, shop, created - 20 * MIN, { brand: s.brand, unitPrice: s.price, warrantyMonths: s.warranty ?? 3, delivery: s.delivery ? { courier: 'Shop rider', fee: 300, etaMin: 60 } : undefined });
  const bought = s.stage === 'bought' || s.stage === 'returned';
  const boughtAt = created + 30 * MIN;
  const m: MartPurchase = {
    purchase: {
      id: `seed-p-${s.id}`, enquiryId: s.e, offerId: o.id, briefId: s.b.id, shop, code: s.code,
      status: s.stage === 'ready' || s.stage === 'dispatched' || s.stage === 'arrived' ? 'reserved' : (s.stage as 'reserved' | 'bought' | 'released' | 'returned' | 'rejected'),
      fulfilment: s.delivery ? 'delivery' : 'pickup', reservedUntil: created + 24 * HOUR, jobRef: s.jobRef,
      ...(bought ? { amount: s.amount ?? s.price, invoiceNo: `INV-${s.code.slice(0, 5)}`, boughtAt, returnBy: boughtAt + 7 * DAY } : {}),
    },
    offer: o, brief: s.b, stage: s.stage, createdAt: created,
    delivery: s.delivery ? { courier: 'Shop rider', payWay: 'arrival' as const, fee: 300, rider: { name: 'Nuwan Perera', phone: '077 123 4567' }, etaAt: T + 35 * MIN } : undefined,
    warrantyUntil: bought && s.warranty ? warrantyEnd(boughtAt, s.warranty) : undefined,
    rating: s.rating ? { stars: s.rating, at: boughtAt + HOUR } : undefined,
    returnReason: s.returnReason,
  };
  const status: PartEnquiry['status'] = s.stage === 'bought' || s.stage === 'returned' ? 'bought' : s.stage === 'released' ? 'cancelled' : 'reserved';
  return { m, o, e: wrap(enquiry(s.e, s.b, status, created - 40 * MIN, created + DAY, s.jobRef), [s.shop]) };
};

const day = (n: number) => n * 1440; // minutes in n days
const orders = [
  order({ id: '1', e: 'seed-e10', b: brief('b-battery', 'Battery 12V 45Ah', PREMIO), shop: 'ps1', price: 18500, brand: 'Amaron', stage: 'reserved', ageMin: 35, code: '482913', warranty: 12 }),
  order({ id: '2', e: 'seed-e11', b: brief('b-filter', 'Air filter', ALTO), shop: 'ps2', price: 2100, brand: 'Denso', stage: 'ready', ageMin: 80, code: '735180', warranty: 3 }),
  order({ id: '3', e: 'seed-e12', b: brief('b-shock', 'Shock absorber (rear)', PREMIO, 'OEM', 2), shop: 'ps4', price: 7400, brand: 'KYB', stage: 'dispatched', ageMin: 150, code: '206547', warranty: 12, delivery: true }),
  order({ id: '4', e: 'seed-e13', b: brief('b-disc', 'Brake disc (front)', PREMIO), shop: 'ps1', price: 9800, brand: 'Brembo', stage: 'bought', ageMin: day(9), code: '610394', warranty: 6, jobRef: JOB }),
  order({ id: '5', e: 'seed-e14', b: brief('b-plug', 'Spark plugs (set of 4)', ALTO, 'OEM', 4), shop: 'ps2', price: 1250, brand: 'NGK', stage: 'bought', ageMin: day(40), code: '118842', warranty: 6, rating: 5 }),
  order({ id: '6', e: 'seed-e15', b: brief('b-belt', 'Timing belt', PREMIO), shop: 'ps3', price: 4600, brand: 'Gates', stage: 'bought', ageMin: day(75), code: '954021', warranty: 12, rating: 4 }),
  order({ id: '7', e: 'seed-e16', b: brief('b-radiator', 'Radiator', ALTO, 'Recon'), shop: 'ps3', price: 12500, stage: 'released', ageMin: day(5), code: '337765' }),
  order({ id: '8', e: 'seed-e17', b: brief('b-alt', 'Alternator', PREMIO, 'Recon'), shop: 'ps2', price: 21000, stage: 'returned', ageMin: day(12), code: '772109', warranty: 3, returnReason: 'වැරදි මාදිලියක්' }),
];

const bareE = (e: PartEnquiry, asked: string[]) => wrap(e, asked, { [asked[0]]: T - 5 * MIN });

export const MART_SEED_ENQUIRIES: MartEnquiry[] = [
  wrap(brakeE, ['ps1', 'ps2', 'ps3'], { ps1: T - 24 * MIN, ps2: T - 20 * MIN, ps3: T - 18 * MIN }),
  wrap(clutchE, ['ps2', 'ps3'], { ps2: T - 100 * MIN, ps3: T - 95 * MIN }),
  bareE(oilE, ['ps1', 'ps2', 'ps3']),
  bareE(wiperE, ['ps1', 'ps4']),
  bareE(gasketE, ['ps2', 'ps3']),
  ...orders.map((x) => x.e),
];
export const MART_SEED_OFFERS: ShopOffer[] = [...brakeOffers, ...clutchOffers, ...orders.map((x) => x.o)];
export const MART_SEED_PURCHASES: MartPurchase[] = orders.map((x) => x.m);
