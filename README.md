# DESERT GUARD 2040

Control centre for a desert explorer: legacy dashboards (SmartBand, SmartBag, Desert AI…,
simulated sensors) plus two working modules:

- **Explore** — expedition recording with the real GPS (or the ESP32 backpack), offline, and **TrailBack** reverse-route guidance.
- **LifeMap** — collaborative, offline-first map of water, shelters, medical help, supplies and dangers, with community verification.

## Run

```bash
npm install
npm start            # build + server on http://localhost:8787 (app + /api)
```

Development with hot reload: `npm run server` in one terminal, `npm run dev` in another (Vite proxies `/api` to 8787).

Tests: `npm test` (unit, Vitest) · `npx playwright install chromium && npm run e2e` (end to end: GPS emulation, offline, sync).

Configuration (build-time env vars): `VITE_API_BASE` (sync backend, see `docs/API.md`), `VITE_TILE_URL`, `VITE_GATEWAY_URL`. Thresholds: `src/shared/config.ts`.

## Offline

The service worker caches the app shell; IndexedDB (Dexie) stores expeditions, route points, resources,
verifications, reports and the sync queue. GPS needs no Internet. Map tiles work offline only for areas
already viewed or prepared with **Préparer la zone hors ligne**; without tiles the route, markers and a coordinate
table still display. OSM's public tile servers forbid bulk downloads: use a provider that allows offline use.

Browser storage can be evicted: export important routes (GPX/JSON) to the backpack's microSD.

Geolocation and service workers need a secure context: `localhost` works; on a phone use HTTPS.

## Layout

```
src/app/       shell, navigation (hash routes)
src/legacy/    original pages ported to React (same CSS, same simulation)
src/explore/   Explore + TrailBack
src/lifemap/   LifeMap
src/shared/    db, sync, connectivity, GPS sources, trust rules, map
server/        reference sync server (node:http, JSON files)
docs/          API contract, ESP32 gateway contract
```
