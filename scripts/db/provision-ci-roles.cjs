const { Pool } = require('pg');

async function main() {
  if (process.env.GITHUB_ACTIONS !== 'true') {
    throw new Error('CI role provisioning is restricted to GitHub Actions');
  }

  const connectionString = process.env.BOOTSTRAP_DATABASE_URL;
  const runtimePassword = process.env.API_DB_PASSWORD;
  const migrationPassword = process.env.MIGRATION_DB_PASSWORD;
  if (!connectionString || !runtimePassword || !migrationPassword) {
    throw new Error('Bootstrap connection and CI role passwords are required');
  }

  const pool = new Pool({ connectionString, max: 1 });
  const literal = (value) => `'${value.replaceAll("'", "''")}'`;
  try {
    await pool.query(`CREATE ROLE talabati_runtime LOGIN PASSWORD ${literal(runtimePassword)}`);
    await pool.query(`CREATE ROLE talabati_migrator LOGIN PASSWORD ${literal(migrationPassword)}`);
    await pool.query('GRANT CONNECT ON DATABASE talabati TO talabati_runtime');
    await pool.query('GRANT CONNECT, CREATE ON DATABASE talabati TO talabati_migrator');
    await pool.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  process.stderr.write(`${JSON.stringify({ event: 'ci.database_setup_failed', errorType })}\n`);
  process.exitCode = 1;
});
