const test = require('node:test');
const assert = require('node:assert');
const load = require('./load.cjs');

const k = load('marketplace/businessKind');
const shopsData = load('constants/martShops');

test('kind follows the link between the two profiles', () => {
  assert.strictEqual(k.businessKindOfShop({}), 'parts-shop');
  assert.strictEqual(k.businessKindOfShop({ garageId: '4' }), 'garage-parts');
  assert.strictEqual(k.businessKindOfGarage({}), 'garage');
  assert.strictEqual(k.businessKindOfGarage({ partsShopId: 'ps11' }), 'garage-parts');
});

test('every tag has a label and the kinds differ', () => {
  const labels = Object.values(k.BUSINESS_TAG).map((t) => t.label);
  assert.strictEqual(new Set(labels).size, 3);
  for (const kind of Object.keys(k.BUSINESS_TAG)) assert.ok(k.businessMeaning(kind).length > 0);
});

test('a listed garage business is a shop with a garage id, and is open for orders like any shop', () => {
  const both = shopsData.MART_SHOPS.filter((s) => s.garageId);
  assert.ok(both.length >= 1, 'the demo has a garage that sells parts');
  for (const shop of both) assert.strictEqual(k.businessKindOfShop(shop), 'garage-parts');
  assert.ok(shopsData.MART_SHOPS.some((s) => !s.garageId), 'and dedicated shops remain');
});

test('a garage recommending its own parts business is told plainly, with no commission', () => {
  const r = load('marketplace/referral');
  const own = r.referralDisclosureOf('Speed Works Garage', { name: 'Speed Works Garage', garageId: '4', referralPercent: 0 });
  assert.ok(!own.includes('%'));
  const other = r.referralDisclosureOf('Speed Works Garage', { name: 'Galle Auto Parts', referralPercent: 3 });
  assert.ok(other.includes('3%'));
  assert.ok(r.referralDisclosureOf('Speed Works Garage', undefined).includes(`${r.DEFAULT_COMMISSION_PERCENT}%`));
});
