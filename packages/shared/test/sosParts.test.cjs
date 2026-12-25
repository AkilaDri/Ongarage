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
