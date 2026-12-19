const assert = require('node:assert/strict');
const { test } = require('node:test');
const { EnvironmentConfigurationError, loadConfig } = require('../../../dist/config/environment');

test('configuration applies safe development defaults and parses exact CORS origins', () => {
  assert.deepEqual(loadConfig({ CORS_ORIGINS: 'https://web.example, https://admin.example' }), {
    nodeEnv: 'development',
    port: 3001,
    databaseUrl: undefined,
    databaseSslMode: 'disable',
    corsOrigins: ['https://web.example', 'https://admin.example'],
    demoEndpointsEnabled: false,
    bodyLimitBytes: 65536,
  });
});

test('configuration rejects invalid ports, origins and non-PostgreSQL URLs', () => {
  assert.throws(() => loadConfig({ PORT: '70000' }), EnvironmentConfigurationError);
  assert.throws(
    () => loadConfig({ CORS_ORIGINS: 'https://web.example/path' }),
    (error) => {
      assert.ok(error instanceof EnvironmentConfigurationError);
      assert.deepEqual(error.fields, ['CORS_ORIGINS']);
      return true;
    },
  );
  assert.throws(
    () => loadConfig({ DATABASE_URL: 'https://example.invalid/database' }),
    (error) => {
      assert.ok(error instanceof EnvironmentConfigurationError);
      assert.deepEqual(error.fields, ['DATABASE_URL']);
      return true;
    },
  );
});

test('production requires a database URL and explicit TLS mode without echoing values', () => {
  assert.throws(
    () => loadConfig({ NODE_ENV: 'production' }),
    (error) => {
      assert.ok(error instanceof EnvironmentConfigurationError);
      assert.ok(error.fields.includes('DATABASE_URL'));
      return true;
    },
  );

  const secretUrl = 'postgresql://private-user:do-not-log@db.invalid/talabi';
  assert.throws(
    () => loadConfig({ NODE_ENV: 'production', DATABASE_URL: secretUrl }),
    (error) => {
      assert.ok(error instanceof EnvironmentConfigurationError);
      assert.ok(error.fields.includes('DATABASE_SSLMODE'));
      assert.ok(!error.message.includes('do-not-log'));
      assert.ok(!error.message.includes(secretUrl));
      return true;
    },
  );
});

test('demo endpoints are off by default and forbidden in production', () => {
  assert.equal(loadConfig({}).demoEndpointsEnabled, false);
  assert.equal(loadConfig({ ENABLE_DEMO_ENDPOINTS: 'true' }).demoEndpointsEnabled, true);
  assert.throws(
    () =>
      loadConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user:password@db.invalid/talabi',
        DATABASE_SSLMODE: 'verify-full',
        ENABLE_DEMO_ENDPOINTS: 'true',
      }),
    (error) => {
      assert.ok(error instanceof EnvironmentConfigurationError);
      assert.deepEqual(error.fields, ['ENABLE_DEMO_ENDPOINTS']);
      return true;
    },
  );
});
