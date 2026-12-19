const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createApplication } = require('../../../dist/http/application');
const { loadConfig } = require('../../../dist/config/environment');

process.env.ENABLE_DEMO_ENDPOINTS = 'true';

async function startApp(config = loadConfig(process.env)) {
  const app = await createApplication(config, false);
  await app.listen(0, '127.0.0.1');
  return app;
}

test('GET /health/live reports process liveness without requiring PostgreSQL', async () => {
  const app = await startApp();
  try {
    const response = await fetch(`${await app.getUrl()}/health/live`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
    assert.match(response.headers.get('x-request-id'), /^[0-9a-f-]{36}$/i);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  } finally {
    await app.close();
  }
});

test('malformed JSON returns a redacted problem response', async () => {
  const app = await startApp();
  try {
    const response = await fetch(`${await app.getUrl()}/demo/rank`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{malformed-private-input',
    });
    const body = await response.text();
    assert.equal(response.status, 400);
    assert.ok(response.headers.get('content-type').includes('application/problem+json'));
    assert.ok(!body.includes('malformed-private-input'));
  } finally {
    await app.close();
  }
});

test('readiness is safely unavailable when DATABASE_URL is not configured', async () => {
  const previous = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  const app = await startApp();
  try {
    const response = await fetch(`${await app.getUrl()}/health/ready`);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      status: 'not_ready',
      dependencies: { postgres: 'not_configured' },
    });
  } finally {
    await app.close();
    if (previous !== undefined) process.env.DATABASE_URL = previous;
  }
});

test('demo ranking validates DTOs and returns eligible companies', async () => {
  const app = await startApp();
  try {
    const url = `${await app.getUrl()}/demo/rank`;
    const post = (body) =>
      fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    const pickup = { lat: 31.5, lon: 34.45 };
    const dropoff = { lat: 31.47, lon: 34.42 };
    const eligible = { id: 'near', hub: pickup, capacity: 2, activeJobs: 0, available: true };
    const response = await post({
      pickup,
      dropoff,
      companies: [eligible, { ...eligible, id: 'busy', activeJobs: 2 }],
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), ['near']);

    const invalid = await post({
      pickup,
      dropoff,
      companies: [{ ...eligible, hub: { lat: 91, lon: 0 } }],
    });
    assert.equal(invalid.status, 400);
    assert.match(invalid.headers.get('content-type'), /application\/problem\+json/);

    const extraProperty = await post({ pickup, dropoff, companies: [], trusted: true });
    assert.equal(extraProperty.status, 400);
  } finally {
    await app.close();
  }
});

test('demo route is not exposed when the explicit development flag is off', async () => {
  const app = await startApp(loadConfig({ ...process.env, ENABLE_DEMO_ENDPOINTS: 'false' }));
  try {
    const response = await fetch(`${await app.getUrl()}/demo/rank`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        pickup: { lat: 0, lon: 0 },
        dropoff: { lat: 0, lon: 0 },
        companies: [],
      }),
    });
    assert.equal(response.status, 404);
    assert.ok(response.headers.get('content-type').includes('application/problem+json'));
  } finally {
    await app.close();
  }
});

test('legacy browser prototype is served only at its explicit path', async () => {
  const app = await startApp();
  try {
    const base = await app.getUrl();
    const response = await fetch(`${base}/prototype/`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /\/prototype\/style\.css/);
    assert.equal((await fetch(`${base}/prototype/style.css`)).status, 200);
    assert.equal((await fetch(base)).status, 404);
  } finally {
    await app.close();
  }
});
