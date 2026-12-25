const { spec } = require('../lib.cjs');

// Garage: a part from the cart is asked where it goes (the workshop or the shop counter) and, when it is sent, how it is paid.
module.exports = spec('Garage · OnMart checkout steps', 'garage', async (t) => {
  // A job in repair asks for a part from its own chat: the request flow opens with the job's vehicle and goes to the shops.
  await t.go('Schedule');
  await t.clickText('වාහනය ලැබුණා');
  await t.checkIn();
  await t.wait(1500);
  await t.clickText('වැඩ ආරම්භ කරන්න');
  await t.wait(1200);
  await t.clickLabel('Open chat inbox');
  await t.wait(700);
  await t.clickLabel((await t.labels('Chat with'))[0]);
  await t.wait(800);
  await t.clickLabel('OnMart කොටස් ඉල්ලන්න');
  await t.wait(800);
  t.check('the job chat opens the part request for the job vehicle', (await t.labels('Step 1 of 4')).length > 0 && (await t.labels('Number plate CAB-7781')).length > 1);
  await t.clickLabel('Next step');
  await t.wait(600);
  await t.clickLabel('Part category brakes');
  await t.type('Part name', 'Brake pads');
  await t.clickLabel('Next step');
  await t.wait(600);
  await t.clickLabel('Next step');
  await t.wait(600);
  t.check('the request goes to the shops around', (await t.labels('ඉල්ලීම වෙළඳසැල් වෙත යවන්න')).length > 0);
  await t.clickLabel((await t.labels('ඉල්ලීම වෙළඳසැල් වෙත යවන්න'))[0]);
  await t.wait(1500);
  // Notices wait their turn, so the confirmation can take a few seconds to appear.
  for (let i = 0; i < 20 && !(await t.has('කොටස් ඉල්ලීම යැව්වා')); i++) await t.wait(500);
  t.check('the request was sent for the job', await t.has('කොටස් ඉල්ලීම යැව්වා'));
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
  t.check('the cart first asks what the part is for', (await t.has('කොටස් මොන දේටද?')) && (await t.labels('For my own stock')).length > 0 && (await t.labels('For the job')).length > 0);
  await t.clickLabel((await t.labels('For the job'))[0]);
  await t.clickText('ඊළඟ ›');
  await t.wait(500);
  t.check('the cart asks where the part goes', (await t.has('කොටස යා යුත්තේ කොහාටද?')) && (await t.labels('Send to the workshop')).length > 0);
  await t.clickText('ඊළඟ ›');
  await t.wait(500);
  t.check('a sent part asks how it is paid', (await t.labels('Pay by bank transfer')).length > 0);
});
