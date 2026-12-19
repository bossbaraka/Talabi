const assert = require('node:assert/strict');
const { test } = require('node:test');
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

test(
  'PostgreSQL runtime role is non-privileged, has foundation schema access and cannot create public schemas',
  {
    skip: connectionString
      ? false
      : 'DATABASE_URL is not configured; run the DB integration profile',
  },
  async () => {
    const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 3000 });
    try {
      const { rows: identityRows } = await pool.query(
        `SELECT current_user AS role_name, role.rolsuper, role.rolbypassrls
         FROM pg_roles AS role WHERE role.rolname = current_user`,
      );
      assert.equal(identityRows.length, 1);
      assert.equal(identityRows[0].role_name, 'talabati_runtime');
      assert.equal(identityRows[0].rolsuper, false);
      assert.equal(identityRows[0].rolbypassrls, false);

      const { rows: schemaRows } = await pool.query(
        `SELECT schema_name FROM information_schema.schemata
         WHERE schema_name IN ('identity', 'organization', 'fulfillment', 'audit')`,
      );
      assert.deepEqual(schemaRows.map((row) => row.schema_name).sort(), [
        'audit',
        'fulfillment',
        'identity',
        'organization',
      ]);

      const { rows: privilegeRows } = await pool.query(
        `SELECT has_schema_privilege(current_user, 'identity', 'USAGE') AS identity_usage,
                has_schema_privilege(current_user, 'organization', 'USAGE') AS organization_usage,
                has_schema_privilege(current_user, 'fulfillment', 'USAGE') AS fulfillment_usage,
                has_schema_privilege(current_user, 'audit', 'USAGE') AS audit_usage,
                has_schema_privilege(current_user, 'public', 'CREATE') AS public_create`,
      );
      assert.deepEqual(privilegeRows, [
        {
          identity_usage: true,
          organization_usage: true,
          fulfillment_usage: true,
          audit_usage: true,
          public_create: false,
        },
      ]);

      await assert.rejects(pool.query('CREATE SCHEMA talabi_runtime_must_not_ddl'));
      await assert.rejects(pool.query('SELECT * FROM talabi_meta.pgmigrations'));
      assert.deepEqual((await pool.query('SELECT 1 AS ready')).rows, [{ ready: 1 }]);
    } finally {
      await pool.end();
    }
  },
);
