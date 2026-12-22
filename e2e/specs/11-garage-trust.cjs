const { spec } = require('../lib.cjs');
// Rewritten 2026-12-22 against the current seed data (the dispute / grace-period part is left to the unit tests).

// Garage: trust score and level ladder.
module.exports = spec('Garage · trust score, levels, grace period', 'garage', async (t) => {
  t.check('level badge in the header', (await t.labels('Level ')).includes('Level trusted'));
  await t.go('Garage profile and hours');
  await t.clickLabel('Open level and trust');
  t.check('weakest-dimension tip', await t.has('වැඩිදියුණු කළ හැකි'));
  t.check('current level marked', await t.has('● ඔබ මෙහි'));
  t.check('the ladder lists the next level', await t.has('ප්‍රිමියර්'));
  await t.escape();

  // The reworked-job (dispute) path needs a finished handover; it is covered by the unit tests for the trust rules.
  await t.shot('garage-trust');
});
