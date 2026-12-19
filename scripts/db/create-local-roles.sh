#!/bin/sh
set -eu

: "${POSTGRES_USER:?PostgreSQL bootstrap user is required}"
: "${POSTGRES_DB:?PostgreSQL database name is required}"
: "${API_DB_PASSWORD:?API_DB_PASSWORD must be set}"
: "${MIGRATION_DB_PASSWORD:?MIGRATION_DB_PASSWORD must be set}"

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --no-psqlrc --set=ON_ERROR_STOP=1 \
  --set=database_name="$POSTGRES_DB" \
  --set=runtime_password="$API_DB_PASSWORD" \
  --set=migration_password="$MIGRATION_DB_PASSWORD" <<'SQL'
SELECT format('CREATE ROLE talabati_runtime LOGIN PASSWORD %L', :'runtime_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'talabati_runtime')
\gexec

SELECT format('CREATE ROLE talabati_migrator LOGIN PASSWORD %L', :'migration_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'talabati_migrator')
\gexec

GRANT CONNECT ON DATABASE :"database_name" TO talabati_runtime;
GRANT CONNECT ON DATABASE :"database_name" TO talabati_migrator;
GRANT CREATE ON DATABASE :"database_name" TO talabati_migrator;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
SQL
