export interface LatLon { lat: number; lon: number }
const R = 6371008.8; // mean Earth radius, metres
const rad = (d: number) => d * Math.PI / 180;

/** Great-circle distance in metres (haversine). */
export function haversine(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing from a to b, degrees clockwise from true north, 0–360. */
export function bearing(a: LatLon, b: LatLon): number {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

export function pathLength(pts: LatLon[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += haversine(pts[i - 1], pts[i]);
  return d;
}

const CARD = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
export const cardinal = (deg: number) => CARD[Math.round(((deg % 360) + 360) % 360 / 45) % 8];

export function formatDistance(m: number): string {
  if (!Number.isFinite(m)) return "—";
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 2 : 1).replace(".", ",")} km`;
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min ${String(s % 60).padStart(2, "0")} s`;
}

export const formatCoord = (p: LatLon) => `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`;

/** Move a point by metres north/east (small distances only; used by the demo GPS). */
export function offset(p: LatLon, northM: number, eastM: number): LatLon {
  return { lat: p.lat + northM / 111_320, lon: p.lon + eastM / (111_320 * Math.cos(rad(p.lat))) };
}
