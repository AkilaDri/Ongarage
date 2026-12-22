const { spec } = require('../lib.cjs');

// Garage: a workshop job from check-in to the owner's closing code. Check-in asks for the odometer, the fuel level and
// whether the owner stays; the diagnosis and parts steps are not covered here any more (they now live in the job chat).
module.exports = spec('Garage · workshop job: check-in to close', 'garage', async (t) => {
  await t.go('Schedule');
  await t.clickText('වාහනය ලැබුණා');
  t.check('check-in asks for odometer and fuel', (await t.has('ඔඩෝමීටරය')) && (await t.has('ඉන්ධන මට්ටම')));
  await t.checkIn();
  await t.wait(1500);
  t.check('vehicle received, waiting for the owner to confirm', await t.has('පරීක්ෂාව'));
  await t.clickText('වැඩ ආරම්භ කරන්න');
  await t.wait(1200);
  t.check('repair step with the work timer', (await t.has('අලුත්වැඩියාව')) && (await t.labels('Work timer')).length >= 1);

  await t.clickText('වැඩ අවසන්');
  const checks = (await t.labels('Handover check')).length;
  for (let i = 1; i <= checks; i++) await t.clickLabel(`Handover check ${i}`);
  await t.clickText('+ ඡායාරූපයක්');
  await t.clickText('වැඩ අවසන් · බිල්පත සකස් කරන්න');
  await t.wait(1500);
  await t.clickText('බිල්පත පාරිභෝගිකයාට යවන්න');
  await t.wait(9000);
  await t.clickText('අයිතිකරුගේ කේතයෙන් අවසන් කරන්න');
  // The sheet's own button simulates the owner's QR scan (typing the six digits is covered by the shared close-sheet tests).
  await t.clickText('QR ස්කෑන් කිරීම අනුකරණය කරන්න');
  await t.wait(1500);
  await t.clickText('සම්පූර්ණ');
  t.check('the job is in the completed list', await t.has('A/C Repair'));
  await t.shot('garage-workshop');
});
