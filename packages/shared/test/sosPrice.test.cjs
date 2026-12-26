const test = require('node:test');
const assert = require('node:assert');
const load = require('./load.cjs');
const { sosPriceTotal } = load('types');

const price = (part) => ({ id: 'p', note: 'x', lines: [{ label: 'work', price: 1500 }], part });

test('a part from stock or OnMart is inside the SOS total', () => {
  assert.equal(sosPriceTotal(price({ name: 'Battery', source: 'own', price: 19800 })), 21300);
  assert.equal(sosPriceTotal(price({ name: 'Battery', source: 'mart', price: 20250 })), 21750);
});

test('a part the customer buys is not in the SOS total', () => {
  assert.equal(sosPriceTotal(price({ name: 'Battery', source: 'customer', price: 19800 })), 1500);
  assert.equal(sosPriceTotal(price(undefined)), 1500);
});
