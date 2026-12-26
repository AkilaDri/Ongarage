const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load.cjs');
const { workshopBill, billWithLate, stopFee, sosFeesTotal, sosJobStep } = load('marketplace/workshop');
const { buildBill, buildEstimate, billHtml, billText, sosFeeLines, SOS_FEES_LABEL } = load('marketplace/billDocument');
const { workshopUpdateTexts } = load('marketplace/jobUpdates');
const { easedRange } = load('utils/eased');

const lines = [
  { id: 'a', kind: 'part', name: 'Radiator hose', qty: 1, price: 4000, source: 'stock' },
  { id: 'b', kind: 'labour', name: 'Fitting', qty: 1, price: 2500 },
  { id: 'c', kind: 'part', name: 'Coolant', qty: 1, price: 1800, source: 'owner' },
];
const sos = (over = {}, fees = {}) => ({
  stage: 'repairing',
  closeCode: '123456',
  sosFees: { callout: 1500, ownTow: 3500, move: 'ownTow', ...fees },
  diagnosis: { findings: '', lines, sentAt: 1 },
  decision: { approvedLineIds: ['a', 'b', 'c'], decidedAt: 2 },
  ...over,
});
const doc = (p) => ({ id: 'j1', issuedAt: 1_700_000_000_000, garage: { name: 'G' }, customer: { name: 'C' }, vehicle: 'V', title: 'SOS', agreedPrice: sosFeesTotal(p), progress: p, warrantyMonths: 3 });

test('the final bill keeps the SOS fees apart from labour, and counts them once', () => {
  assert.deepEqual(workshopBill(5000, sos()), { labour: 2500, parts: 4000, total: 11500, fees: 5000, ownerParts: 1800 });
});

test('a job that is not from an SOS has no fees on its bill', () => {
  const p = sos({ sosFees: undefined });
  assert.deepEqual(workshopBill(5000, p), { labour: 7500, parts: 4000, total: 11500, ownerParts: 1800 });
});

test('lines added at handover keep the fees in the total', () => {
  const late = [{ id: 'l', kind: 'labour', name: 'x', qty: 1, price: 1000, via: 'phone' }];
  assert.deepEqual(billWithLate({ labour: 2500, parts: 4000, fees: 5000, total: 11500 }, late), { labour: 3500, parts: 4000, fees: 5000, total: 12500 });
});

test('refusing the repair costs the SOS fees only, with no inspection fee on top', () => {
  assert.equal(stopFee(sos()), 5000);
  assert.equal(stopFee(sos({}, { ownTow: 0, move: 'drive' })), 1500);
  assert.equal(stopFee(sos({ sosFees: undefined })), 1500);
});

test('a tow paid to someone else is said on the bill but never added', () => {
  const p = sos({}, { ownTow: 0, move: 'contactTow', paidTow: { name: 'Sunil Towing', fee: 6000 } });
  const b = buildBill(doc(p));
  assert.equal(b.total, 8000);
  assert.equal(b.fees, 1500);
  assert.ok(b.footnotes.some((f) => f.includes('Sunil Towing')));
  assert.deepEqual(sosFeeLines(p).map((l) => l.amount), [1500]);
});

test('the printed bill lists the fees under their own heading and adds up', () => {
  const b = buildBill(doc(sos()));
  assert.equal(b.sections[0].title, SOS_FEES_LABEL);
  assert.equal(b.labour + b.parts + b.fees, b.total);
  assert.equal(b.sections.flatMap((s) => s.lines).reduce((t, l) => t + l.amount, 0), b.total);
  for (const text of [billHtml(b), billText(b)]) assert.ok(text.includes(SOS_FEES_LABEL));
});

test('a refused repair gives a bill of the fees only, with no warranty', () => {
  const p = sos({ stage: 'closed', decision: undefined, diagnosis: undefined }, { refused: true });
  const b = buildBill(doc(p));
  assert.equal(b.total, 5000);
  assert.equal(b.warrantyMonths, undefined);
});

test('the estimate lists the fees apart from the work', () => {
  const e = buildEstimate({ number: 'E', issuedAt: 1, garage: { name: 'G' }, customer: { name: 'C' }, vehicle: 'V', title: 'T', base: 5000, baseLabel: 'base', fees: 5000, lines });
  assert.equal(e.labour, 2500);
  assert.equal(e.fees, 5000);
  assert.equal(e.total, 11500);
});

test('the page has five steps', () => {
  assert.deepEqual(['booked', 'received', 'diagnosing', 'awaitingApproval', 'repairing', 'readyForHandover', 'disputed', 'declined', 'closed'].map(sosJobStep), [0, 1, 1, 2, 3, 4, 4, 4, 5]);
});

test('extra work on an SOS job is one chat message with one total; other jobs keep parts and work apart', () => {
  const x = { id: 'x1', reason: 'Belt worn', lines: [{ id: 'p', kind: 'part', name: 'Belt', qty: 1, price: 2400 }, { id: 'w', kind: 'labour', name: 'Belt fitting', qty: 1, price: 800 }], sentAt: 3 };
  const before = sos();
  const found = workshopUpdateTexts(before, { ...before, extras: [x] });
  assert.equal(found.length, 1);
  for (const word of ['Belt fitting', '2,400', '800', '3,200']) assert.ok(found[0].text.includes(word), word);
  const plain = sos({ sosFees: undefined });
  assert.equal(workshopUpdateTexts(plain, { ...plain, extras: [x] }).length, 2);
});

test('an eased range keeps its ends, never goes back in time, and follows the curve', () => {
  const r = easedRange([0, 0.3, 1], [0, 0, 1], (t) => t * t, 4);
  assert.deepEqual(r.inputRange.slice(0, 2), [0, 0.3]);
  assert.equal(r.inputRange.at(-1), 1);
  assert.equal(r.outputRange.at(-1), 1);
  assert.equal(r.inputRange.length, r.outputRange.length);
  assert.ok(r.inputRange.every((v, i) => !i || v > r.inputRange[i - 1]));
  assert.equal(r.outputRange[3], 0.25);
});
