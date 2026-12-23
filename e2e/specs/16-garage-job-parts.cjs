const { spec } = require('../lib.cjs');

// Garage: the approved part of a job is ordered from the shops (request, quote, order, received) and then the work can be finished.
// The battery job also covers the owner's reported problem after the handover (rework).
module.exports = spec('Garage · job parts: order to received, then rework', 'garage', async (t) => {
  await t.go('Schedule');
  await t.clickText('පැමිණියා');
  await t.checkIn();
  await t.wait(1500);
  await t.clickText('වැඩ ආරම්භ කරන්න');
  await t.wait(1200);
  await t.clickLabel('Order approved parts');
  await t.wait(800);
  await t.clickText('වෙළඳසැල් වෙත යවන්න');
  await t.wait(17000);
  const dump = async (k) => console.log(k, (await t.page.evaluate(() => [...document.querySelectorAll('[tabindex="0"]')].filter((e) => /🔩|කොටස්|කොටස/.test(e.textContent) && e.textContent.length < 90).map((e) => e.textContent))).join(' || '));
  await dump('D1');
  await t.go('OnMart');
  await t.wait(1000);
  await t.clickLabel('Open job parts');

  await t.wait(1000);
  t.check('the job part waits for quotes on the Job parts page', await t.has('Battery 12V 45Ah'));
  await t.clickText('Battery 12V 45Ah');
  await t.wait(800);
  await t.clickText('Recon සඳහා අයිතිකරුගෙන් අවසර ඉල්ලන්න');
  await t.wait(17000);
  t.check('the shops quote after Recon is approved', await t.has('ගෙන්වන්න'));
  await t.clickText('ගෙන්වන්න');
  await t.wait(16000);
  t.check('the part reaches the garage and waits to be checked', await t.has('කොටස් ගරාජයට පැමිණියා'));
  await t.clickText('ලැබුණා');
  await t.wait(1200);
  await t.go('Schedule');
  await t.wait(1000);
  await t.clickText('නැහැ').catch(() => {});
  await t.clickText('වැඩ අවසන්');
  const checks = (await t.labels('Handover check')).length;
  for (let i = 1; i <= checks; i++) await t.clickLabel(`Handover check ${i}`);
  await t.clickText('+ ඡායාරූපයක්');
  await t.clickText('නැහැ');
  await t.clickText('වැඩ අවසන් · බිල්පත සකස් කරන්න');
  await t.wait(1500);
  await t.clickText('බිල්පත පාරිභෝගිකයාට යවන්න');
  await t.wait(12000);
  await t.clickLabel('Open chat inbox');
  await t.wait(700);
  await t.clickLabel('Chat with කවිෂා රත්නායක');
  await t.wait(800);
  t.check('the owner reports a problem after the handover', await t.has('ඩෑෂ්බෝඩ් බැටරි ලයිට් එක'));
  await t.clickText('නැවත පරීක්ෂා කර හදන්න');
  await t.wait(1200);
  t.check('rework puts the job back into repair', await t.has('අවසන්'));
});
