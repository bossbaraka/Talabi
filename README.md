# Talabati

See the [Phase 1 architecture proposal](docs/architecture.md).

## Development setup (Phase 2)

Use Node.js 22+ and npm. `npm ci && npm test` builds the API and tests its liveness endpoint. `npm start` serves `GET /health/live` on port 3000 after compilation. Liveness does not imply database readiness.

The separate local infrastructure profile requires Docker Compose. Set `POSTGRES_PASSWORD` to a locally generated value in a gitignored `.env` file, and run `docker compose up -d --wait`. This exposes PostgreSQL/PostGIS and Redis on loopback only. The database bootstrap account is for local administration, not the future API role. No application data is stored by this scaffold.

Backend source lives in `apps/api/src`; future bounded contexts under `apps/api/src/modules` will separate domain, application ports, and adapters. The web, driver, and worker applications will be added when they have executable behavior rather than empty directories.

## Interactive prototype

Run `npm ci`, `npm run build`, and `npm start`, then open the preview on port 3000. Create a customer or store request, accept the company offer in the tracking tab, assign a demo driver, start, and confirm delivery. The directory also supports creating a sample company and sending a simulated store inquiry. Use fictitious data only: order text, profiles, inquiries and state are browser-local, while coordinates and candidate-company inputs are sent to the stateless ranking endpoint. Offers and GPS are simulated, with no real accounts, shared storage, access control, background notifications or map tiles. A loaded page can queue a request while offline; offline cold launch is not supported.
