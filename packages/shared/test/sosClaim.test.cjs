// SOS claim rule (marketplace/sosClaim.ts): the first garage to accept an SOS request holds it, and the claim is final.
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load.cjs');

const sc = load('marketplace/sosClaim');

test('the first garage to accept an unclaimed request wins it', () => {
  const r = sc.claimSos({}, 'sos-1', 'g-a', 100);
  assert.equal(r.ok, true);
  assert.deepEqual(r.claims, { 'sos-1': { garageId: 'g-a', at: 100 } });
  assert.equal(sc.isTakenBy(r.claims, 'sos-1', 'g-a'), true);
  assert.equal(sc.claimedBy(r.claims, 'sos-1'), 'g-a');
});

test('a second garage is refused with the winner id', () => {
  const first = sc.claimSos({}, 'sos-1', 'g-a', 100);
  const second = sc.claimSos(first.claims, 'sos-1', 'g-b', 200);
  assert.equal(second.ok, false);
  assert.equal(second.by, 'g-a');
  assert.equal(second.reason, 'taken');
  assert.equal(sc.isTakenBy(first.claims, 'sos-1', 'g-b'), false);
});

test('the same garage accepting again is ok and keeps its first claim time', () => {
  const first = sc.claimSos({}, 'sos-1', 'g-a', 100);
  const again = sc.claimSos(first.claims, 'sos-1', 'g-a', 900);
  assert.equal(again.ok, true);
  assert.deepEqual(again.claims['sos-1'], { garageId: 'g-a', at: 100 });
});

test('a blank request id is refused as unknown and nothing is recorded', () => {
  const before = { 'sos-1': { garageId: 'g-a', at: 100 } };
  const r = sc.claimSos(before, '', 'g-b', 200);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'unknown');
  assert.equal(r.by, null);
  assert.deepEqual(before, { 'sos-1': { garageId: 'g-a', at: 100 } });
  assert.equal(sc.claimSos({}, '   ', 'g-a', 1).ok, false);
  assert.equal(sc.claimSos({}, 'sos-1', '', 1).ok, false);
});

test('a refused claim does not change the record', () => {
  const claims = { 'sos-1': { garageId: 'g-a', at: 100 } };
  const snapshot = JSON.stringify(claims);
  const r = sc.claimSos(claims, 'sos-1', 'g-b', 200);
  assert.equal(r.ok, false);
  assert.equal(JSON.stringify(claims), snapshot);
});

test('a successful claim returns a new record and leaves the input untouched', () => {
  const claims = { 'sos-1': { garageId: 'g-a', at: 100 } };
  const r = sc.claimSos(claims, 'sos-2', 'g-b', 300);
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(claims), ['sos-1']);
  assert.deepEqual(Object.keys(r.claims).sort(), ['sos-1', 'sos-2']);
});

test('claims on different requests do not interfere', () => {
  const a = sc.claimSos({}, 'sos-1', 'g-a', 100);
  const b = sc.claimSos(a.claims, 'sos-2', 'g-b', 110);
  assert.equal(b.ok, true);
  assert.equal(sc.claimedBy(b.claims, 'sos-1'), 'g-a');
  assert.equal(sc.claimedBy(b.claims, 'sos-2'), 'g-b');
  assert.equal(sc.claimedBy(b.claims, 'sos-3'), undefined);
});

test('returning a request releases only this garage\'s claim', () => {
  const claims = { 'sos-1': { garageId: 'g-a', at: 100 }, 'sos-2': { garageId: 'g-b', at: 110 } };
  const after = sc.releaseSos(claims, 'sos-1', 'g-a');
  assert.deepEqual(Object.keys(after), ['sos-2']);
  assert.equal(sc.claimSos(after, 'sos-1', 'g-b', 200).ok, true);
  assert.equal(sc.releaseSos(claims, 'sos-2', 'g-a'), claims);
  assert.equal(Object.keys(claims).length, 2);
});
