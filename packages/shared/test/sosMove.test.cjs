const test = require('node:test');
const assert = require('node:assert');
const load = require('./load.cjs');
const { canTakeVehicleIn, sosTowOnBill, sosTowNow, sosTowBlock } = load('marketplace/sosMove');

const tow = (move, fee = 3500, extra = {}) => ({ id: 't', move, fee, ...extra });

test('only the garage\'s own tow goes on its bill; only a tow contact is paid at once', () => {
  assert.deepStrictEqual(['drive', 'ownTow', 'contactTow', 'onGarage'].map((m) => sosTowOnBill(tow(m))), [0, 3500, 0, 0]);
  assert.deepStrictEqual(['drive', 'ownTow', 'contactTow', 'onGarage'].map((m) => sosTowNow(tow(m))), [0, 0, 3500, 0]);
});

test('a tow plan needs its price, and a contact also a name and phone', () => {
  assert.strictEqual(sosTowBlock(tow('drive', 0)), null);
  assert.strictEqual(sosTowBlock(tow('onGarage', 0)), null);
  assert.ok(sosTowBlock(tow('ownTow', 0)));
  assert.ok(sosTowBlock(tow('contactTow', 3500)));
  assert.ok(sosTowBlock(tow('contactTow', 3500, { contactName: 'Sunil' })));
  assert.strictEqual(sosTowBlock(tow('contactTow', 3500, { contactName: 'Sunil', contactPhone: '077 345 6789' })), null);
});

test('only a garage can take the vehicle in, not a mobile technician', () => {
  assert.strictEqual(canTakeVehicleIn('garage'), true);
  assert.strictEqual(canTakeVehicleIn('technician'), false);
});
