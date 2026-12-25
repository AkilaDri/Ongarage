const test = require('node:test');
const assert = require('node:assert');
const load = require('./load.cjs');

const { sosPartFor, sosPartPrice, sosPartShops } = load('marketplace/sosParts');

test('a battery breakdown asks for the catalogue battery at the OnMart reference price', () => {
  assert.equal(sosPartFor('battery'), 'Battery 12V 45Ah');
  assert.equal(sosPartPrice('Battery 12V 45Ah'), 19800);
});

test('every breakdown part has its own price, not the default', () => {
  for (const b of ['mechanical', 'battery', 'tire', 'fuel', 'overheating', 'accident', 'other']) assert.notEqual(sosPartPrice(sosPartFor(b)), 3600, b);
});

test('a shop offer totals the part and the delivery', () => {
  const [first] = sosPartShops({ latitude: 6.0535, longitude: 80.221 }, 'Battery 12V 45Ah');
  assert.equal(first.order.total, first.order.unit + first.order.fee);
});

test('offers are within an hour, new parts before reconditioned ones', () => {
  const offers = sosPartShops({ latitude: 6.0535, longitude: 80.221 }, 'Battery 12V 45Ah');
  assert.ok(offers.length > 1);
  assert.ok(offers.every((o) => o.order.etaMin <= 60));
  assert.notEqual(offers[0].order.partType, 'Recon');
  const firstRecon = offers.findIndex((o) => o.order.partType === 'Recon');
  if (firstRecon >= 0) assert.ok(offers.slice(firstRecon).every((o) => o.order.partType === 'Recon'));
});
