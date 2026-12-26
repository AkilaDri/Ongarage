const test = require('node:test');
const assert = require('node:assert');
const load = require('./load.cjs');

const { SOS_MAX_KM, calloutFeeFor, sosInReach } = load('marketplace/callout');

test('the call-out fee is Rs. 500 inside the first kilometre', () => {
  assert.equal(calloutFeeFor(0), 500);
  assert.equal(calloutFeeFor(0.4), 500);
  assert.equal(calloutFeeFor(1), 500);
});

test('every further kilometre, or part of one, adds Rs. 250', () => {
  assert.equal(calloutFeeFor(1.4), 750);
  assert.equal(calloutFeeFor(2), 750);
  assert.equal(calloutFeeFor(2.6), 1000);
  assert.equal(calloutFeeFor(3.8), 1250);
});

test('an SOS reaches 25 km and no farther', () => {
  assert.equal(SOS_MAX_KM, 25);
  assert.equal(sosInReach(25), true);
  assert.equal(sosInReach(25.1), false);
  assert.equal(sosInReach(165.6), false);
});
