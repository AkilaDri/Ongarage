const { spec } = require('../lib.cjs');

// Owner parts for a running job: staying at the garage, the discs become a task (not an approval); prices are asked from the job card, an offer is
// chosen and collected in the pop-up over the card, and the part is done only when the garage has checked it.
module.exports = spec('Owner · job part, from the task to the garage check', 'user', async (t) => {
  await t.clickText('Activity');
  await t.clickLabel('I am at the garage');
  // About 20 s for the talk about the waiting report, then the repair finds the discs.
  await t.wait(34000);
  t.check('the part is a task, with no approval asked', (await t.has('ඔබ කොටසක් ගෙන ආ යුතුයි')) && !(await t.has('අමතර වැඩ බලා අනුමත කරන්න')));
  t.check('the owner can say they did not agree', (await t.labels('I did not agree to Brake disc')).length > 0);
  await t.clickLabel('Ask prices for Brake disc');
  // The short OnMart request: the parts, then who gets them and for how long.
  await t.wait(800);
  await t.shot('owner-job-part-ask-parts');
  await t.clickLabel('Open basket part Brake disc');
  await t.wait(500);
  await t.shot('owner-job-part-ask-open');
  await t.clickText('හරි, ඊළඟ ›');
  await t.wait(600);
  await t.shot('owner-job-part-ask-who');
  await t.clickText('ඊළඟ ›');
  await t.wait(600);
  await t.shot('owner-job-part-ask-summary');
  await t.clickText('වෙත යවන්න');
  await t.wait(800);
  t.check('the card shows the request is waiting', await t.has('පිළිතුරු බලාපොරොත්තුවෙන්'));
  await t.wait(45000);
  await t.clickLabel('Open the part Brake disc');
  const offers = await t.labels('Offer from ');
  t.check('offers open over the job card', offers.length > 0);
  await t.shot('owner-job-part-offers');
  await t.clickLabel('Show all the offers as rows');
  await t.wait(500);
  await t.shot('owner-job-part-rows');
  await t.clickLabel('Show the offers as cards');
  await t.clickLabel('Open the map');
  await t.wait(2500);
  await t.shot('owner-job-part-map');
  await t.clickLabel('Close the map');
  await t.wait(500);
  await t.clickLabel(offers[0]);
  await t.wait(500);
  await t.shot('owner-job-part-chosen');
  await t.clickText('මේ කොටස ගන්න');
  await t.clickText('තහවුරු කරන්න ›');
  await t.clickLabel('Collect from the shop');
  await t.clickText('වෙන් කරන්න');
  await t.wait(1000);
  t.check('no pop-up: the job card follows the order', await t.has('ඇණවුම බලන්න'));
  await t.wait(9000);
  await t.clickLabel('Check the part Brake disc');
  await t.shot('owner-job-part-counter');
  await t.clickLabel('The part is right');
  await t.wait(1000);
  // Nothing to tap: the garage receives the part and checks it on its own (the demo: 8 s to bring it, 10 s to check).
  t.check('bought: the garage confirms, the owner has no button', !(await t.has('ගරාජයට භාර දුන්නා')));
  await t.wait(20000);
  // The demo garage turns down the first Brake disc it receives (a demonstration only), so the way back can be tried.
  t.check('a wrong part is not done: the return steps show', await t.has('වැරදි කොටසක්'));
  await t.clickLabel('Open the part Brake disc');
  await t.clickText('වෙළඳසැලට ආපසු දෙන්න');
  await t.wait(1500);
  t.check('after the return the part can be asked for again', await t.has('මිල ඉල්ලන්න'));
  await t.shot('owner-job-part-done');
});
