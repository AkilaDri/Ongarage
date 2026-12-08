const { spec } = require('../lib.cjs');
module.exports = spec('tmp account', 'user', async (t) => {
  await t.page.setViewport({ width: 412, height: 915 });
  await t.page.waitForFunction(() => document.body.innerText.includes('Akila'), { timeout: 120000 });
  await t.wait(1200);
  await t.clickText('Account');
  await t.wait(14000);
  await t.shot('acc-top');
  if (await t.has('ගෙවන හැටි බලන්න')) {
    await t.clickLabel('See how to pay'); await t.wait(800); await t.shot('acc-owed-dest');
    await t.clickText('Account'); await t.wait(800);
  }
  await t.clickLabel('Vehicle details'); await t.wait(800); await t.shot('acc-details');
  await t.clickLabel('Edit vehicle details'); await t.wait(800); await t.shot('acc-edit');
  await t.escape(); await t.wait(500);
  await t.clickLabel('Open payment record'); await t.wait(800); await t.shot('acc-pay');
  await t.escape(); await t.wait(500);
  if ((await t.labels('Book the next service')).length) { await t.clickLabel('Book the next service'); await t.wait(1200); await t.shot('acc-book'); }
});
