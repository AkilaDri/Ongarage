const { spec } = require('../lib.cjs');

// Owner OnMart: nearby shops and filters, a part search with live-stock availability, asking every nearby shop,
// reserving the offer, the purchase code, inspecting and buying at the counter, the warranty card and rating;
// service kits and the open wall.
module.exports = spec('Owner · OnMart search, reserve and buy', 'user', async (t) => {
  await t.clickLabel('OnMart');
  t.check('opens on nearby shops', await t.has('Galle Auto Parts'));
  t.check('OnMart sections use the bottom navigation', (await t.labels('OnMart shops')).length > 0 && (await t.labels('OnMart mine')).length > 0 && (await t.labels('OnMart wall')).length > 0 && (await t.labels('OnMart orders')).length > 0);
  t.check('the page opens with Home\'s top: the vehicle and the two actions', (await t.labels('Your vehicle Premio CAD-8821')).length > 0 && (await t.labels('Ask for a part')).length > 0 && (await t.labels('Open wall shortcut')).length > 0);
  await t.clickLabel('Open the map');
  await t.wait(2500); // the map is slow to draw on a busy machine
  t.check('nearby shop map shows the owner and shop locations', (await t.labels('My location')).length > 0 && (await t.labels('Map shop')).length > 0);
  t.check('the map has the distance slider', (await t.labels('Search range')).length > 0);
  await t.clickLabel('Close map');
  await t.wait(500);
  t.check("Quick Parts shows the vehicle's part categories", (await t.labels('Part group engine')).length > 0 && (await t.labels('Part group electrical')).length > 0 && (await t.labels('Part group hybrid')).length > 0 && (await t.labels('Part group suspension')).length > 0);
  await t.clickLabel('See all shops');
  await t.wait(600);
  t.check('the full list is ranked without commissions', await t.has('ගරාජවල කොමිස් මත රඳා නොපවතී'));
  t.check('the full list holds the sorting and distance filters', (await t.labels('Sort price')).length > 0 && (await t.labels('Range wider')).length + (await t.labels('Range nearby')).length > 0);
  await t.clickLabel('Open shop stock');
  t.check('shop stock opens in a separate window', (await t.has('වෙළඳසැල් තොගයේ කොටස්')) && (await t.has('Galle Auto Parts')));
  await t.clickLabel('Close shop stock');
  await t.wait(600);
  await t.clickLabel('Close sheet');
  await t.wait(600);
  t.check('the landing page: ad banners, offer tiles, kits and deals', (await t.has('දැන්වීම')) && (await t.has('ගනුදෙනු සහ දීමනා')) && (await t.has('කට්ටල')) && (await t.has('වට්ටම්')));
  await t.clickLabel('Offer view deals');
  t.check('deal cards show the discount', await t.has('−15%'));
  await t.clickLabel('Offer view kits');
  t.check('shop rows: one nearby row with its three choices, and the paid Featured row', (await t.has('විශේෂාංග · දැන්වීම්')) && (await t.has('ඔබට ළඟම')) && (await t.has('ඉහළ ශ්‍රේණිය')) && (await t.has('ඉක්මන් පිළිතුරු')));
  await t.clickLabel('Part group brakes');
  t.check('a part group opens the search with availability', (await t.has('Brake pads (front)')) && (await t.has('✓ තොගයේ ඇත')));
  t.check('the group offers its parts as chips', (await t.labels('Part Brake pads (rear)')).length > 0);
  await t.clickLabel('Clear search');
  t.check('clearing the text stays on the search page', (await t.labels('Back from search')).length > 0);
  await t.clickLabel('Back from search');
  await t.clickLabel('See all shops');
  await t.wait(600);
  await t.clickLabel('Sort price');
  t.check('shops can be sorted', await t.has('Galle Auto Parts'));
  await t.clickLabel('Close sheet');
  await t.wait(600);

  // Service kit comparison
  await t.clickLabel('Kit brake');
  t.check('the kit shows which shops have every part and the total', (await t.has('බ්‍රේක් සේවාව')) && (await t.has('3/3 තොගයේ')));
  await t.escape();

  // Search a part: live-stock shops say whether they have it
  await t.type('Search parts', 'brake pad');
  t.check('availability shows on the shops that publish stock', (await t.has('✓ තොගයේ ඇත')) && (await t.has('Brake pads (front)')));
  await t.clickLabel('Ask all shops');
  // Four steps: vehicle, part, details, summary. The named part is already on the part step.
  t.check('a named part opens the request on its vehicle step', (await t.has('OnMart කොටස් ඉල්ලීම')) && (await t.has('මගේ වාහනය')));
  await t.clickText('ඊළඟ ›');
  t.check('the part step carries the searched part', await t.has('කොටසේ නම'));
  await t.clickText('ඊළඟ ›');
  await t.clickText('ඊළඟ ›');
  t.check('there is no recipient step', !(await t.has('කාට යවන්නද')));
  t.check('the summary carries the part and the vehicle before sending', (await t.has('ඔබේ කොටස් ඉල්ලීම')) && (await t.has('Brake pads')) && (await t.has('Premio')));
  await t.clickText('ඉල්ලීම වෙළඳසැල් වෙත යවන්න');
  // A shop takes about 40 s to find a part. The offers are cards on the request.
  await t.wait(45000);
  // Answered, so it has moved from Pending to Received.
  await t.clickText('Received');
  await t.wait(900);
  t.check('offers arrive with a price tag and a fitment note', (await t.has('Galle Auto Parts')) && (await t.has('වෙළඳපොළ මිල')) && (await t.has('ගැළපෙන බව වෙළඳසැල තහවුරු කළා')));

  // Reserve at Galle Auto Parts through the cart: confirmed there, collected at the shop with a code
  await t.clickInCard('Galle Auto Parts', 'Cart එකට දමන්න');
  await t.wait(1500);
  await t.clickLabel('Open the cart');
  await t.wait(900);
  await t.clickLabel('Confirm the order at Galle Auto Parts');
  await t.clickText('වෙන් කරන්න');
  await t.wait(1500);
  t.check('the order lists the purchase code', (await t.labels('Close code')).length > 0);
  // Back out of the shop's chat, then close the pop-up.
  await t.clickLabel('Back');
  await t.wait(900);
  if ((await t.labels('Close sheet')).length > 0) await t.clickLabel('Close sheet');
  await t.wait(9000);
  await t.clickLabel('OnMart orders');
  await t.wait(1200);
  await t.clickLabel('Order Brake pads (front)');
  await t.wait(1200);
  t.check('the shop got it ready', await t.has('කවුන්ටරයේ සූදානම්'));

  // At the counter: inspect, then buy
  await t.clickText('කොටස පරීක්ෂා කරන්න');
  await t.clickLabel('The part is right');
  t.check('bought: warranty card and invoice', (await t.has('වගකීම')) && (await t.has('බිල්පත')) && (await t.has('INV-')));
  await t.clickLabel('Rate 5 stars');
  t.check('a verified purchase can be rated', await t.has('★★★★★'));
  await t.shot('owner-mart-bought');

  // The open wall (the order's record is closed first: it lies over the bottom bar)
  if ((await t.labels('Close details')).length > 0) {
    await t.clickLabel('Close details');
    await t.wait(900);
  }
  for (let i = 0; i < 3 && (await t.labels('Close sheet')).length > 0; i++) {
    await t.clickLabel('Close sheet');
    await t.wait(900);
  }
  // A notice from the purchase can lie over the section tabs for a few seconds.
  await t.wait(6000);
  await t.clickLabel('OnMart wall');
  await t.wait(600);
  t.check('the wall is a feed: a "what part do you need?" box and other owners\' posts', (await t.has('මොන කොටසද ඔබට අවශ්‍ය?')) && (await t.has('Toyota Aqua headlamp')) && (await t.has('Honda Fit Hybrid IMA battery')));
  t.check('search, my vehicle and unanswered chips sit above the feed', (await t.labels('Search the feed')).length > 0 && (await t.labels('Posts for my vehicle')).length > 0 && (await t.labels('Posts nobody has answered')).length > 0);
  t.check('a found post says so', await t.has('✓ හමුවුණා'));

  // "Me too" and comment (the last post on the page)
  const wants = () => t.page.evaluate(() => Number(([...document.querySelectorAll('[aria-label="Me too"]')].pop().innerText.match(/\d+/) || [NaN])[0]));
  const before = await wants();
  await t.clickLabel('Me too');
  t.check('"me too" is counted', (await wants()) === before + 1, [before, await wants()]);
  await t.clickLabel('Comment on post');
  t.check('comments open with a box to write one', (await t.labels('Write a comment')).length > 0);

  // Tell the poster directly that you have the part
  await t.clickLabel('I have this part');
  t.check('"I have it" opens a private reply to the poster', await t.has('පෝස්ට් කළ අයට පෞද්ගලිකව දැනුම් දෙන්න'));
  await t.clickLabel('Send reply to poster');
  await t.clickLabel('Accept feed rules');
  await t.wait(900);
  t.check('the poster is told directly', await t.has('සෘජුවම දැනුම් දුන්නා'));
  // The reply opens a private chat with the poster: back to the feed.
  await t.wait(1500);
  if ((await t.labels('Back')).length > 0) await t.clickLabel('Back');
  await t.wait(900);

  // Search the feed by the part's name
  await t.page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); });
  await t.wait(300);
  await t.clickLabel('Search the feed');
  await t.type('Search the feed', 'IMA battery');
  t.check('a search filters the posts', (await t.has('Honda Fit Hybrid IMA battery')) && !(await t.has('Toyota Aqua headlamp')));
  await t.clickLabel('Close search');
  await t.wait(400);

  // Post a part of your own, find it under "my posts", then delete it
  await t.clickLabel('What part do you need?');
  await t.wait(800);
  t.check('writing a post is one screen, not the order form', (await t.labels('Post description')).length > 0 && (await t.labels('Part name')).length > 0 && !(await t.has('කාට යවන්නද')));
  await t.type('Part name', 'Wagon R wiper motor');
  await t.type('Post description', 'Front motor, used is fine');
  // A voice note goes with the post
  await t.clickText('හඬ සටහනක්');
  await t.wait(2500);
  await t.clickText('/ 0:'); // the running timer is the stop button
  await t.clickText('On Feed එකට දමන්න');
  await t.wait(1500);
  await t.clickText('මගේ (');
  await t.wait(500);
  t.check('the post carries its description', await t.has('Front motor, used is fine'));
  t.check('"my posts" shows only my post', (await t.has('Wagon R wiper motor')) && !(await t.has('Toyota Aqua headlamp')));
  t.check('the voice note can be played on the post', (await t.labels('Play voice note')).length > 0);
  await t.clickLabel('My post options');
  t.check('edit and delete wait behind the post menu', (await t.labels('Edit my post')).length > 0);
  await t.clickLabel('Delete my post');
  t.check('deleting asks first', await t.has('මෙම පෝස්ට් එක මකන්නද?'));
  await t.clickLabel('Confirm delete post');
  await t.wait(600);
  t.check('the post is deleted from my posts', await t.has('ඔබගේ පෝස්ට්\u00a0නැත'));

  // A part nobody has (the demo's "xyz"): asked of the whole island, then offered to On Feed in the same window as a new post
  // Notices can lie over the section tabs, so try until the Shops page is there.
  for (let i = 0; i < 5 && (await t.labels('Ask for a part')).length === 0; i++) {
    await t.wait(5000);
    if ((await t.labels('Back from search')).length > 0) await t.clickLabel('Back from search');
    else await t.clickText('Shops');
    await t.wait(900);
  }
  await t.clickLabel('Ask for a part');
  await t.wait(900);
  await t.clickText('ඊළඟ ›');
  await t.type('Part name', 'xyz bracket');
  await t.clickText('ඊළඟ ›');
  await t.clickText('ඊළඟ ›');
  await t.clickLabel('Change ලැබෙන්නේ');
  await t.page.evaluate(() => document.querySelector('[aria-label="Search range"]').scrollIntoView({ block: 'center' }));
  await t.wait(400);
  const box = await (await t.page.$('[aria-label="Search range"]')).boundingBox();
  await t.page.mouse.click(box.x + box.width * 0.85, box.y + 22);
  await t.wait(400);
  await t.clickText('ඉල්ලීම වෙළඳසැල් වෙත යවන්න');
  await t.wait(50000);
  t.check('after the whole island has nothing, On Feed is offered', await t.has('On Feed එකට දමන්න'));
  await t.clickText('On Feed එකට දමන්න');
  await t.wait(900);
  const typed = await t.page.evaluate(() => document.querySelector('[aria-label="Part name"]')?.value);
  t.check('the post window opens filled from the request', typed === 'xyz bracket' && (await t.labels('Post description')).length > 0, typed);
});
