# e-ILP — Arunachal Pradesh Inner Line Permit Platform

A full-stack, multi-tenant e-governance platform for issuing, verifying, and
enforcing Inner Line Permits — citizen portal, official review, police
verification, check-gate enforcement, command centre, analytics, blockchain
audit trail, and DPDP-compliant consent management.

> **Status:** local development build. Auth/eKYC/face/blockchain/map are
> demo-grade (clearly labelled in-app); the permit lifecycle, RBAC, storage,
> migrations, gate logging, and analytics are real.

---

## Tech stack

| Layer | Tech |
| --- | --- |
| Monorepo | pnpm workspaces + Turborepo |
| Frontend | Next.js 15 (App Router) · TypeScript · Tailwind v4 · shadcn/ui · TanStack Query/Table · Zustand · Recharts · Auth.js v5 |
| Backend | NestJS 11 · TypeORM 1.0 · PostgreSQL 16 (pgvector) · Passport JWT (Keycloak JWKS) · Swagger |
| Infra | Docker Compose → PostgreSQL · Redis · MinIO · Keycloak (via Colima on macOS) |
| Auth | Keycloak (OIDC SSO) · realm roles → NestJS `RolesGuard` |

## Repository layout

```
apps/
  api/        NestJS API (clean / hexagonal architecture)
    src/
      core/             domain (framework-free)
      application/      use-cases, DTOs, services
      infrastructure/   TypeORM entities, auth (JWT/roles), storage (MinIO), migrations
      presentation/     controllers + feature modules
    scripts/seed.ts     demo-data seeder
  web/        Next.js app (App Router, route groups, server + client components)
packages/     ui · config-typescript · config-eslint (placeholders)
docker/postgres/init.sql   enables pgvector/pgcrypto/uuid-ossp/btree_gin
docs/KEYCLOAK_SETUP.md     manual realm/client/user setup
docker-compose.yml         local infrastructure
```

---

## Prerequisites

- **Node.js 22** (`.nvmrc`) and **pnpm 11**
- **Docker** via **Colima** (macOS): `brew install colima docker && colima start`

## Quick start

```bash
# 1. Install
make install                 # or: pnpm install

# 2. Environment files
make env                     # copies the three .env.example files

# 3. Infrastructure (Postgres, Redis, MinIO, Keycloak)
colima start                 # if not already running
make up                      # docker compose up -d   (wait for healthy)

# 4. Keycloak: create realm/client/user  (see docs/KEYCLOAK_SETUP.md)
#    realm: eilp · client: eilp-web · user: testuser / Test@123
#    Put the client secret in apps/web/.env.local (AUTH_KEYCLOAK_SECRET)

# 5. Database schema + demo data
make migrate                 # apply TypeORM migrations  (also auto-runs on API boot)
make seed                    # populate demo permits/gates/incidents/docs

# 6. Run the apps (two terminals, or `make dev`)
make api                     # NestJS  → http://localhost:3333
make web                     # Next.js → http://localhost:3000
```

Open **http://localhost:3000**, sign in as **`testuser` / `Test@123`**.

---

## Run commands

| `make` | Equivalent | Description |
| --- | --- | --- |
| `make help` | — | List all targets |
| `make install` | `pnpm install` | Install workspace dependencies |
| `make env` | `cp .env.example …` | Create local `.env` / `.env.local` files |
| `make up` | `docker compose up -d` | Start infrastructure |
| `make down` | `docker compose down` | Stop & remove infra containers (keeps volumes) |
| `make stop` | `docker compose stop` | Pause infra containers |
| `make ps` | `docker compose ps` | Infra status |
| `make logs` | `docker compose logs -f` | Tail infra logs |
| `make reset-infra` | `docker compose down -v` | ⚠️ Remove infra **and volumes** (wipes data) |
| `make dev` | `pnpm dev` (turbo) | Run **both** apps in dev mode |
| `make api` | `pnpm --filter api start:dev` | API only (`:3333`) |
| `make web` | `pnpm --filter web dev` | Web only (`:3000`) |
| `make build` | `pnpm build` (turbo) | Build both apps |
| `make lint` | `pnpm lint` (turbo) | Lint both apps |
| `make migrate` | `pnpm --filter api migration:run` | Apply DB migrations |
| `make migrate-revert` | `pnpm --filter api migration:revert` | Revert last migration |
| `make seed` | `pnpm --filter api seed` | Seed demo data (re-runnable; resets tables) |
| `make clean` | — | Remove `node_modules`, `dist`, `.next`, `.turbo` |

## Local ports

The local `.env` remaps host ports to avoid clashing with other stacks
(`.env.example` keeps conventional defaults).

| Service | Local URL |
| --- | --- |
| Web (Next.js) | http://localhost:3000 |
| API (NestJS) | http://localhost:3333 · Swagger: `/api/docs` |
| Keycloak | http://localhost:8081 (admin: `admin` / `admin`) |
| PostgreSQL | `localhost:5433` (`eilp` / `eilp_dev`) |
| MinIO | API `:9002` · Console http://localhost:9003 (`admin` / `minio_dev_password`) |
| Redis | `localhost:6380` |

---

## Modules & routes

**Citizen:** `/` landing · `/apply` 5-step wizard · `/dashboard/citizen` permit hub
(tracker + QR) · `/verify/[id]` public QR verification.

**Officials** (role-gated, linked from `/dashboard`):
- `/dashboard/admin` — review queue, filters, bulk approve
- `/dashboard/police` — verification queue (clear/flag/reject, watchlist)
- `/gate` — check-gate scanner (GO/STOP, entry/exit log)
- `/enforcement` — DTF (search, overstays, movements, incidents)
- `/dashboard/command` — command centre (KPIs, gate map, charts)
- `/dashboard/analytics` — MIS reports
- `/dashboard/audit` — blockchain audit trail
- `/dashboard/settings` — gates, RBAC, templates, permit types, health
- `/dashboard/consent` — DPDP consent management

**Auth demos:** `/auth` (OTP · 2FA · Aadhaar eKYC · face/liveness) → hand off to Keycloak SSO.

## Roles (Keycloak realm roles)

`citizen` · `desk-officer` · `supervisor` · `dept-admin` · `police-verifier`
· `gate-officer` · `dtf` · `super-admin`. The seed assigns **all** roles to
`testuser` for demoing every screen. (Re-login after a role change to refresh
the token.)

## Key API endpoints (`/api/v1`, Bearer token)

```
POST /permits                      create (citizen)
GET  /permits/my-applications      own permits (paginated)
GET  /permits/:id                  detail (owner or official)
GET  /permits                      list + filters (officials)
PATCH/permits/:id/review           mark/approve/reject (officials)
PATCH/permits/:id/police           clear/flag/reject (police)
POST /permits/:id/documents        upload to MinIO
GET  /permits/:id/verify           public QR validity (no auth)
POST /gate/scan · GET /gate/events
GET  /enforcement/{overstays,search,incidents}
GET  /analytics/{summary,applications-by-day,monthly,status-breakdown,top-gates,origins,overstays}
GET  /audit/permit/:id[/verify]
```

---

## Troubleshooting

- **`Cannot connect to the Docker daemon`** — start Colima: `colima start`, then `make up`.
- **API can't reach the DB** — confirm Postgres is healthy (`make ps`) and `apps/api/.env` `DATABASE_URL` port matches the mapped host port (`5433`).
- **401 from the API with a valid login** — `KEYCLOAK_ISSUER` / `AUTH_KEYCLOAK_ISSUER` must equal the token `iss` exactly (`http://localhost:8081/realms/eilp`).
- **Officials see "permission required"** — sign out/in to refresh realm roles in the token.
- **Schema is migration-managed** (`DB_SYNCHRONIZE=false`). After changing an entity, add a migration (`pnpm --filter api migration:generate`).
- **First Keycloak boot** takes ~30s before healthy.
