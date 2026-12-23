const { spec } = require('../lib.cjs');

// Garage: a job in repair asks the owner to approve extra work, from the job chat. The request is sent with a labour line,
// and the chat then shows it waiting for the owner (the "extra work" button is replaced by the phone-call button).
module.exports = spec('Garage · job chat: extra work request', 'garage', async (t) => {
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
  t.check('the job chat offers extra work while repairing', (await t.has('කොටසක් / වැඩක් ඉල්ලන්න')) && (await t.has('OnMart කොටස් ඉල්ලන්න')));
  await t.clickText('කොටසක් / වැඩක් ඉල්ලන්න');
  await t.wait(800);
  await t.type('Estimate findings', 'Brake pads are worn');
  await t.type('New labour name', 'Wheel alignment');
  await t.clickLabel('Add labour line');
  await t.wait(500);
  t.check('the labour line adds to the new total', await t.has('රු. 12,500'));
  await t.clickText('ඇස්තමේන්තුව යවන්න');
  await t.wait(1500);
  t.check('the request waits for the owner: a phone-call button replaces extra work', (await t.has('ඇමතුම')) && !(await t.has('කොටසක් / වැඩක් ඉල්ලන්න')));
});
