const { spec } = require('../lib.cjs');

// Garage: a part from the cart is asked where it goes (the workshop or the shop counter) and, when it is sent, how it is paid.
module.exports = spec('Garage · OnMart checkout steps', 'garage', async (t) => {
  await t.go('OnMart');
  await t.wait(1500);
  await t.clickLabel((await t.labels('OnMart '))[1]);
  await t.wait(1000);
  await t.clickLabel('Add Galle Auto Parts to cart');
  await t.wait(1000);
  await t.clickLabel('Open the cart');
  await t.wait(600);
  await t.clickLabel('Confirm the order at Galle Auto Parts');
  await t.wait(600);
  t.check('the cart asks where the part goes', (await t.has('කොටස යා යුත්තේ කොහාටද?')) && (await t.labels('Send to the workshop')).length > 0);
  await t.clickText('ඊළඟ ›');
  await t.wait(500);
  t.check('a sent part asks how it is paid', (await t.labels('Pay by bank transfer')).length > 0);
});
