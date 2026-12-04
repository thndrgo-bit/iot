# DESERT GUARD 2040 — Sync API contract

This is the contract between the web app (Explore + LifeMap) and a backend.
`server/` is a **reference implementation** (Node, JSON files). The future game
backend only has to implement the same endpoints; then build the app with
`VITE_API_BASE=https://your-game-backend/api`.

All IDs are client-generated UUIDs. All times are Unix milliseconds.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Reachability check (`{ ok: true, serverTime }`). The app pings it every 15 s. |
| POST | `/api/sync` | Push a batch of queued operations (max 500). |
| GET | `/api/resources?since=<ms>&bbox=<minLon,minLat,maxLon,maxLat>` | Resources changed since `since`, with all their verifications and reports. |
| GET | `/api/resources/:id` | One resource + verifications + reports. |
| GET | `/api/expeditions?userId=` | Expeditions (optionally for one explorer). |
| GET | `/api/expeditions/:id/points` | Route points ordered by `seq`. |

### POST /api/sync

```json
{ "ops": [ { "opId": "uuid", "entity": "resource", "record": { ... }, "baseVersion": 3 } ] }
```

`entity` ∈ `expedition | routePoint | resource | verification | report`.

Response: `{ "results": [ { "opId": "uuid", "status": "applied" | "duplicate" | "conflict" | "rejected", "record"?: {...}, "serverRecord"?: {...}, "error"?: "..." } ], "serverTime": 0 }`

Rules the backend **must** follow:

1. **Idempotent by `opId`.** Replaying an op returns `duplicate`, never applies twice.
2. **Persist before answering.** The client deletes an op from its queue only after `applied`/`duplicate`.
3. **Missing dependency → no result.** If a verification/report arrives before its resource, omit it from `results`; the client retries.
4. **Resources use optimistic locking.** `baseVersion: null` = creation. An edit whose `baseVersion` ≠ current `version` returns `conflict` with `serverRecord`; nothing is overwritten. Only the contributor may edit.
5. **Verifications and reports are append-only.** Never delete history.
6. **Trust is computed server-side** with the same rules as `src/shared/trust.ts` (shared code): no self-confirmation, one confirmation per explorer, one report of each type per explorer → otherwise `rejected` with a reason.
7. Demo records never reach the server (the client filters them).

## Trust rules (configurable in `src/shared/config.ts`)

| Status | Rule |
|---|---|
| `UNVERIFIED` | Only the contributor's report |
| `COMMUNITY_CONFIRMED` | ≥ 1 independent confirmation |
| `VERIFIED` | ≥ 3 independent confirmations |
| `DISPUTED` | Any "does not exist" report, or a single safety report |
| `EXPIRED` | No confirmation for 180 days (90 for water), or ≥ 3 "does not exist" reports with no confirmation since |
| `REPORTED_DANGEROUS` | ≥ 2 independent safety reports (contaminated water, hazard) |

Existence (`trustStatus`), availability (`availability`) and potability (`potability`) are
**separate fields**. `potability` is only ever `unverified`, `contamination_reported` or
`not_applicable`: no confirmation count ever makes water "potable".

GPS position attached to a verification/report is **proximity evidence**, not proof.

## Suggested SQL schema (PostgreSQL + PostGIS)

```sql
CREATE TABLE expeditions (
  id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL, started_at timestamptz NOT NULL, ended_at timestamptz,
  status text NOT NULL CHECK (status IN ('recording','paused','completed')),
  total_distance double precision NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL
);
CREATE TABLE route_points (
  id uuid PRIMARY KEY, expedition_id uuid NOT NULL REFERENCES expeditions(id) ON DELETE CASCADE,
  sequence_number int NOT NULL, geom geography(Point,4326) NOT NULL,
  altitude double precision, accuracy double precision, timestamp timestamptz NOT NULL,
  UNIQUE (expedition_id, sequence_number, id)
);
CREATE INDEX ON route_points (expedition_id, sequence_number);

CREATE TABLE resources (
  id uuid PRIMARY KEY, contributor_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL, category text NOT NULL CHECK (category IN ('water','shelter','medical','supplies','danger')),
  subtype text, description text, observations text,
  geom geography(Point,4326) NOT NULL, gps_accuracy double precision,
  condition text NOT NULL, availability text NOT NULL, potability text NOT NULL,
  trust_status text NOT NULL, confirmations int NOT NULL DEFAULT 0,
  photo_url text, version int NOT NULL DEFAULT 1,
  observed_at timestamptz, created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL, last_verified_at timestamptz
);
CREATE INDEX resources_geom_gist ON resources USING gist (geom);
CREATE INDEX ON resources (updated_at);

CREATE TABLE resource_verifications (
  id uuid PRIMARY KEY, resource_id uuid NOT NULL REFERENCES resources(id),
  verifier_id uuid NOT NULL REFERENCES users(id),
  verification_type text NOT NULL CHECK (verification_type IN ('confirm','condition_update','observation')),
  geom geography(Point,4326), gps_accuracy double precision,
  observation text, condition text, availability text, created_at timestamptz NOT NULL
);
-- one confirmation per explorer per resource
CREATE UNIQUE INDEX one_confirm_per_user ON resource_verifications (resource_id, verifier_id) WHERE verification_type = 'confirm';

CREATE TABLE resource_reports (
  id uuid PRIMARY KEY, resource_id uuid NOT NULL REFERENCES resources(id),
  reporter_id uuid NOT NULL REFERENCES users(id),
  report_type text NOT NULL CHECK (report_type IN ('nonexistent','water_unavailable','water_contaminated','shelter_inaccessible','hazard')),
  description text, geom geography(Point,4326), gps_accuracy double precision, created_at timestamptz NOT NULL,
  UNIQUE (resource_id, reporter_id, report_type)
);
CREATE TABLE sync_ops (op_id uuid PRIMARY KEY, status text NOT NULL, error text, created_at timestamptz NOT NULL DEFAULT now());
```

Self-confirmation is a rule the API enforces (`verifier_id <> resources.contributor_id`).

## Identity

There are no accounts yet: each device has a local explorer ID (`src/shared/identity.ts`).
When the game provides accounts, return the logged-in user's ID there and authenticate `/api/sync`.
