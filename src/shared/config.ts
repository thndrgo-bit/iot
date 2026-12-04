// Every tunable lives here. Values can be overridden at build time with VITE_* env vars.
const env = (import.meta as any).env ?? {};

export const config = {
  /** Base URL of the sync API. Point this at the game backend later (see docs/API.md). */
  apiBase: (env.VITE_API_BASE as string) || "/api",
  /** OSM-compatible tile template. OSM's own servers forbid bulk/offline download: use a provider that allows it. */
  tileUrl: (env.VITE_TILE_URL as string) || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  tileAttribution: (env.VITE_TILE_ATTRIBUTION as string) || "© OpenStreetMap",
  tilePrefetchMax: 400,
  /** Local gateway relaying the ESP32 backpack GPS (see docs/ESP32_GATEWAY.md). */
  gatewayUrl: (env.VITE_GATEWAY_URL as string) || "ws://192.168.4.1:81/gps",

  recorder: {
    minDistanceM: 5,          // ignore moves smaller than this (or accuracy/2 if larger)
    maxIntervalMs: 60_000,    // but keep at least one point per minute while recording
    rejectAccuracyM: 100,     // fixes worse than this are not recorded
    flagAccuracyM: 30         // fixes worse than this are recorded but flagged
  },
  trailBack: { arrivalRadiusM: 15 },
  gps: { lostAfterMs: 30_000 },

  trust: {
    communityConfirmedAt: 1,  // independent confirmations → COMMUNITY_CONFIRMED
    verifiedAt: 3,            // independent confirmations → VERIFIED
    dangerReportsAt: 2,       // independent safety reports → REPORTED_DANGEROUS
    goneReportsAt: 3,         // independent "n'existe pas" reports, none confirmed since → EXPIRED
    expiryDays: 180,          // no confirmation for this long → EXPIRED
    waterExpiryDays: 90
  },
  sync: { intervalMs: 30_000, batchSize: 200, healthEveryMs: 15_000 }
};

export type TrustConfig = typeof config.trust;
