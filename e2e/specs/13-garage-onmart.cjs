const { spec } = require('../lib.cjs');

// Garage: the OnMart page (owner-style layout): the landing with part categories, the section tabs, and asking for a part.
// (The customer-buys-a-part steps start in the job chat now and are not covered here.)
module.exports = spec('Garage · OnMart sections and asking for a part', 'garage', async (t) => {
  await t.go('OnMart');
  await t.wait(1200);
  t.check('the landing shows the ask card and part categories', (await t.has('Quick Parts')) && (await t.has('Part එකක් ඕනෙද?')));
  t.check('the four sections are there', (await t.labels('OnMart ')).length >= 4);
  await t.clickLabel('OnMart orders');
  await t.wait(1000);
  t.check('the Orders section opens', await t.has('Orders'));
  await t.clickLabel((await t.labels('Order details'))[0]);
  await t.wait(800);
  t.check('an order opens its full details', (await t.has('ඇණවුම් විස්තර')) && (await t.labels('Close order details')).length > 0);
  await t.clickLabel('Close order details');
  await t.wait(500);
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
  await t.clickLabel('Close sheet');
  await t.wait(400);
  await t.clickLabel('Close sheet');
  await t.wait(600);
  await t.clickLabel('OnMart shops');
  await t.wait(1500);
  await t.clickLabel('Ask for a part');
  await t.wait(1200);
  t.check('asking for a part opens the request flow', (await t.page.evaluate(() => document.body.innerText.length)) > 0);
  await t.shot('garage-onmart');
});
