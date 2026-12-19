// OnMart display data and helpers shared by the owner and garage apps (marketplace/martShared.ts).
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load.cjs');

const m = load('marketplace/martShared');

test('pickup and delivery steps list their stage ids in order', () => {
  assert.deepEqual(m.MART_PICKUP_STAGES, ['reserved', 'ready', 'bought']);
  assert.deepEqual(m.MART_DELIVERY_STAGES, ['reserved', 'dispatched', 'arrived', 'bought']);
  assert.deepEqual(m.MART_PICKUP_STEPS.map((s) => s.id), m.MART_PICKUP_STAGES);
  assert.deepEqual(m.MART_DELIVERY_STEPS.map((s) => s.id), m.MART_DELIVERY_STAGES);
});

test('every step has a Sinhala label', () => {
  for (const s of [...m.MART_PICKUP_STEPS, ...m.MART_DELIVERY_STEPS]) assert.ok(s.label.length > 0);
  assert.equal(m.MART_DELIVERY_STEPS[1].label, 'මගදී');
});

test('the return reasons are the four the apps offer', () => {
  assert.equal(m.MART_RETURN_REASONS.length, 4);
  assert.equal(m.MART_RETURN_REASONS[0], 'වැරදි කොටසක්');
});

test('enquiry status labels cover the five statuses', () => {
  assert.deepEqual(Object.keys(m.MART_ENQUIRY_STATUS).sort(), ['bought', 'cancelled', 'expired', 'open', 'reserved']);
  assert.equal(m.MART_ENQUIRY_STATUS.expired, 'කල් ඉකුත් විය');
});

test('a deal part gets the emoji of the start of its name, or a wrench-and-bolt', () => {
  assert.equal(m.dealEmojiFor('Brake pads (front)'), '🛑');
  assert.equal(m.dealEmojiFor('Engine oil 4L'), '🛢️');
  assert.equal(m.dealEmojiFor('Spark plugs (set)'), '🔌');
  assert.equal(m.dealEmojiFor('Unknown part'), '🔩');
});

test('roundTo50 rounds to the nearest 50, ties up', () => {
  assert.equal(m.roundTo50(0), 0);
  assert.equal(m.roundTo50(24), 0);
  assert.equal(m.roundTo50(25), 50);
  assert.equal(m.roundTo50(1234), 1250);
  assert.equal(m.roundTo50(1200), 1200);
});

test('a stock line goes to the first category whose words match', () => {
  assert.equal(m.stockCategoryIdOf('Brake pads (front)'), 'brakes');
  assert.equal(m.stockCategoryIdOf('Battery 12V 45Ah'), 'battery');
  assert.equal(m.stockCategoryIdOf('Oil filter'), 'oil');
  assert.equal(m.stockCategoryIdOf('Alternator'), 'electrical');
  assert.equal(m.stockCategoryIdOf('AC gas'), 'ac');
  assert.equal(m.stockCategoryIdOf('Timing belt'), 'engine');
  assert.equal(m.stockCategoryIdOf('Headlight bulb'), 'lights');
  assert.equal(m.stockCategoryIdOf('Wiper blade'), 'other');
});

test('the category list has unique ids and every category has a name and a pattern', () => {
  const ids = m.STOCK_CATEGORIES.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of m.STOCK_CATEGORIES) {
    assert.ok(c.name.length > 0 && c.emoji.length > 0);
    assert.ok(c.match instanceof RegExp);
  }
  assert.equal(m.STOCK_OTHER.id, 'other');
});

test('a sub-category drops the position and size detail', () => {
  assert.equal(m.stockSubOf('Brake pads (front)'), 'Brake pads');
  assert.equal(m.stockSubOf('Spark plugs (set)'), 'Spark plugs');
  assert.equal(m.stockSubOf('Battery 12V 45Ah'), 'Battery');
  assert.equal(m.stockSubOf('Alternator'), 'Alternator');
});
