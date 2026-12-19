const { test } = require('node:test');
const assert = require('node:assert/strict');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../../../dist/app.module');

test('GET /health/live reports process liveness', async () => {
  const app = await NestFactory.create(AppModule, { logger: false });
  try {
    await app.listen(0, '127.0.0.1');
    const response = await fetch(`${await app.getUrl()}/health/live`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    await app.close();
  }
});

test('demo ranking validates input and returns eligible companies', async () => {
  const app = await NestFactory.create(AppModule, { logger: false });
  try {
    await app.listen(0, '127.0.0.1');
    const url = `${await app.getUrl()}/demo/rank`;
    const post = body => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const pickup = { lat: 31.5, lon: 34.45 };
    const dropoff = { lat: 31.47, lon: 34.42 };
    const eligible = { id: 'near', hub: pickup, capacity: 2, activeJobs: 0, available: true };
    const response = await post({ pickup, dropoff, companies: [eligible, { ...eligible, id: 'busy', activeJobs: 2 }] });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), ['near']);
    assert.equal((await post({ pickup, dropoff, companies: [{ ...eligible, hub: { lat: 91, lon: 0 } }] })).status, 400);
  } finally {
    await app.close();
  }
});
