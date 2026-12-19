const assert = require('node:assert/strict');
const { test } = require('node:test');
const { quote } = require('../../../public/commercial.js');
const offer = {
  code: 'SAVE10',
  enabled: true,
  until: '2027-01-01',
  min: 1000,
  limit: 1,
  percent: 10,
};
const input = {
  total: 1259,
  code: ' save10 ',
  profile: { plan: 'growth', status: 'active', offers: [offer] },
  orders: [],
  today: '2027-01-01',
};
test('normalizes codes and computes discounts in integer agorot', () => {
  assert.deepEqual(quote(input), { code: 'SAVE10', discount: 125, payable: 1134 });
});
test('checks plan, expiry, minimum and redemption cap; cancelled orders release usage', () => {
  assert.deepEqual(quote({ ...input, profile: { ...input.profile, plan: 'start' } }), {
    error: 'plan',
  });
  assert.deepEqual(quote({ ...input, today: '2027-01-02' }), { error: 'unavailable' });
  assert.deepEqual(quote({ ...input, total: 999 }), { error: 'minimum' });
  const order = { status: 'delivered', promotion: { code: 'SAVE10' } };
  assert.deepEqual(quote({ ...input, orders: [order] }), { error: 'limit' });
  assert.equal(quote({ ...input, orders: [{ ...order, status: 'cancelled' }] }).payable, 1134);
});
