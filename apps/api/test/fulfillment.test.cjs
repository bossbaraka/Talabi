const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rankCompanies } = require('../../../dist/modules/fulfillment/domain/dispatch');
const { decideOffer } = require('../../../dist/modules/fulfillment/domain/offer');

const pickup = { lat: 31.5, lon: 34.45 };
const dropoff = { lat: 31.47, lon: 34.42 };
const company = {
  id: 'near',
  available: true,
  capacity: 4,
  activeJobs: 1,
  hubs: [pickup],
  zones: [{ south: 31.4, north: 31.6, west: 34.3, east: 34.6 }],
};

test('ranks eligible companies and skips full, unavailable, uncovered and previously offered companies', () => {
  assert.deepEqual(
    rankCompanies(
      pickup,
      dropoff,
      [
        { ...company, id: 'far', hubs: [{ lat: 31.54, lon: 34.46 }] },
        { ...company, id: 'excluded' },
        { ...company, id: 'full', activeJobs: 4 },
        { ...company, id: 'offline', available: false },
        { ...company, id: 'pickup-only', zones: [{ ...company.zones[0], south: 31.49 }] },
        company,
      ],
      new Set(['excluded']),
    ),
    ['near', 'far'],
  );
});

test('uses workload and stable company ID for equal distances', () => {
  assert.deepEqual(
    rankCompanies(pickup, dropoff, [
      company,
      { ...company, id: 'z', activeJobs: 0 },
      { ...company, id: 'a', activeJobs: 0 },
    ]),
    ['a', 'z', 'near'],
  );
});

test('rejects invalid pickup coordinates', () => {
  assert.throws(() => rankCompanies({ ...pickup, lat: Infinity }, dropoff, [company]), RangeError);
});

const offer = { id: 'o', requestId: 'r', companyId: 'near', expiresAtMs: 100, status: 'PENDING' };

test('accepts or declines a pending offer for the assigned company before expiry', () => {
  for (const [decision, status] of [
    ['ACCEPT', 'ACCEPTED'],
    ['DECLINE', 'DECLINED'],
  ]) {
    assert.deepEqual(decideOffer(offer, 'near', decision, 99, false), {
      ok: true,
      offer: { ...offer, status },
    });
  }
  assert.equal(offer.status, 'PENDING');
});

test('rejects foreign companies, exact-deadline acceptance and already awarded requests', () => {
  assert.deepEqual(decideOffer(offer, 'foreign', 'ACCEPT', 99, false), {
    ok: false,
    code: 'NOT_FOUND',
  });
  assert.deepEqual(decideOffer(offer, 'near', 'ACCEPT', 100, false), {
    ok: false,
    code: 'EXPIRED',
  });
  assert.deepEqual(decideOffer(offer, 'near', 'ACCEPT', 99, true), {
    ok: false,
    code: 'ALREADY_AWARDED',
  });
  assert.deepEqual(decideOffer({ ...offer, status: 'REVOKED' }, 'near', 'ACCEPT', 99, false), {
    ok: false,
    code: 'NOT_PENDING',
  });
});
