# Talabi (طلباتي)

Talabi is a Gaza-first delivery marketplace and logistics SaaS. The current production-oriented work is a foundation, not a complete marketplace. The architecture proposal and product/phase status are documented in [`docs/phase-1-product-architecture.md`](docs/phase-1-product-architecture.md); the earlier [`docs/architecture.md`](docs/architecture.md) is retained as historical proposal material. Proposed architectural decisions are recorded in [`docs/adr/`](docs/adr/).

## Current implementation boundary

- NestJS API foundation with centralized configuration/validation, safe problem responses, request IDs, security headers, liveness and PostgreSQL readiness checks.
- PostgreSQL/PostGIS local container and versioned migration runner. Runtime and migration roles are distinct; the API runtime role is not a database owner or superuser.
- Next.js Arabic RTL foundation page. It clearly states that customer/company workflows, payment and tracking are not enabled. API rewrites are server-side; browser code uses relative paths.
- The earlier browser prototype remains available at `/prototype/` and is explicitly **demo-only**. Its orders, companies, promotions, dispatch, tracking and cash operations are browser-local simulations. Do not enter real personal/customer data.
- No authentication, production orders, company accounts, billing, actual notifications, route/GPS tracking or financial ledger has been implemented.

## Requirements

- Node.js 22 or newer and npm.
- Docker Compose for the local PostgreSQL/PostGIS profile. Docker is not required to run the API's liveness route or unit tests.

## Local setup

1. Install dependencies and create local environment values:

   ```sh
   npm ci
   cp .env.example .env
   ```

   Replace all three local passwords in `.env` with unique random values. Keep the password values in the connection URLs synchronized and percent-encode special URL characters. `.env` is gitignored. These are local development credentials only.

2. Start PostgreSQL/PostGIS and apply the reviewed foundation migration:

   ```sh
   docker compose up -d --wait
   npm run db:migrate
   ```

   PostgreSQL initialization creates `talabati_runtime` and `talabati_migrator`; the admin credential is for local bootstrap only. The runtime API connects using `DATABASE_URL`; migrations use `TALABI_MIGRATION_DATABASE_URL`. Do not use the admin account as an application runtime credential.

   The `redis` Compose service is under the `optional` profile and is not used by this foundation. No Redis dependency is required for the API or migration runner.

3. Start the API and web app in separate shells:

   ```sh
   npm run dev:api   # http://localhost:3001
   npm run dev:web   # http://localhost:3000
   ```

   Open the web app at port 3000. Its server-side rewrites proxy `/backend/*`, `/health/*`, `/demo/*`, and `/prototype/*` to the API; browser-facing code should use relative paths, never `localhost` to reach the API. The prototype is also available directly from the API at `http://localhost:3001/prototype/`.

4. To run the API without watch mode:

   ```sh
   npm run build:api
   npm start
   ```

   To run the combined production build, use `npm run build`. Production requires a configured PostgreSQL URL and an explicit TLS-enabled `DATABASE_SSLMODE`; no database credentials are bundled into the web app. A production web build also requires `TALABI_API_ORIGIN`, which is compiled into the server-side rewrite configuration. Supply the correct API origin during the web build; do not use a loopback default in a deployed artifact.

## Verification commands

```sh
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run db:migrate
npm run test:integration
npm run build
npm audit --audit-level=high
```

`npm test` builds the API and runs unit plus PostgreSQL integration tests. The integration test is explicitly skipped when `DATABASE_URL` is absent; when it is configured, PostgreSQL must be running and migrations applied. CI provisions a fresh PostGIS/PostgreSQL database and separate test roles, applies migrations, runs the integration test, dependency audit and production build.

## Health endpoints

- `GET /health/live` reports process liveness and does not require PostgreSQL.
- `GET /health/ready` returns HTTP 200 only when the configured PostgreSQL connection responds; it reports `not_configured` or `down` without leaking connection details otherwise.
- `POST /demo/rank` is a development/demo endpoint and is disabled by default. Enable it only in a local/test environment with `ENABLE_DEMO_ENDPOINTS=true`; production configuration rejects that setting. It ranks caller-supplied sample companies and is not a real dispatch API.

## Migration and data safety

Migrations live in `apps/api/migrations/` and are applied as `talabati_migrator`. The current migration only establishes empty context schemas and runtime default privileges; it does not create product tables. Migrations are applied explicitly, not automatically on API startup. Rollback is available with `npm run db:rollback` but must be reviewed before use against any database with data. Never delete a database volume or run destructive reset commands to solve a migration issue.

Compose initialization scripts run only when PostgreSQL initializes an empty data directory. If an existing local volume predates role setup, preserve it and provision roles deliberately; do not use `docker compose down -v` as a shortcut. Production backup, restore and migration rehearsal are not yet implemented.
