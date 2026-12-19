const contextSchemas = ['identity', 'organization', 'fulfillment', 'audit'];

exports.up = (pgm) => {
  for (const schema of contextSchemas) {
    pgm.createSchema(schema, { ifNotExists: true });
    pgm.sql(`GRANT USAGE ON SCHEMA "${schema}" TO talabati_runtime`);
    pgm.sql(
      `ALTER DEFAULT PRIVILEGES IN SCHEMA "${schema}" ` +
        'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO talabati_runtime',
    );
    pgm.sql(
      `ALTER DEFAULT PRIVILEGES IN SCHEMA "${schema}" ` +
        'GRANT USAGE, SELECT ON SEQUENCES TO talabati_runtime',
    );
  }
};

exports.down = (pgm) => {
  for (const schema of [...contextSchemas].reverse()) {
    pgm.dropSchema(schema, { ifExists: true });
  }
};
