import { bearing, haversine, pathLength, type LatLon } from "../shared/geo";

// TrailBack: guide the explorer back along their own recorded route, in reverse.
// Pure functions only — the UI feeds positions in and draws what comes out.

export interface TrailBackState {
  /** Recorded route reversed: index 0 = last recorded point, last index = starting point. */
  route: LatLon[];
  /** Index (in route) of the waypoint the explorer is heading to. route.length = arrived. */
  nextIdx: number;
}

export interface Guidance {
  state: TrailBackState;
  arrived: boolean;
  next: LatLon | null;
  distToNext: number;
  remaining: number;      // to the starting point, following the route
  bearingToNext: number | null; // degrees from true north
  progress: number;       // 0–1 of the route already walked back
}

export function startTrailBack(chronological: LatLon[], pos: LatLon | null): TrailBackState {
  const route = [...chronological].reverse();
  if (!pos || route.length === 0) return { route, nextIdx: 0 };
  // Snap onto the route: head for the nearest recorded point first.
  let best = 0, bestD = Infinity;
  route.forEach((p, i) => { const d = haversine(pos, p); if (d < bestD) { bestD = d; best = i; } });
  return { route, nextIdx: best };
}

export function guide(state: TrailBackState, pos: LatLon | null, accuracy: number | null, arrivalRadiusM: number): Guidance {
  const { route } = state;
  let nextIdx = state.nextIdx;
  if (pos && route.length) {
    const radius = Math.max(arrivalRadiusM, accuracy ?? 0);
    // Advance past every waypoint already reached (including shortcuts further along). Never go backwards.
    let furthest = -1;
    for (let i = nextIdx; i < route.length; i++) if (haversine(pos, route[i]) <= radius) furthest = i;
    if (furthest >= 0) nextIdx = furthest + 1;
  }
  const arrived = route.length > 0 && nextIdx >= route.length;
  const next = arrived || !route.length ? null : route[nextIdx];
  const distToNext = pos && next ? haversine(pos, next) : arrived ? 0 : NaN;
  const remaining = arrived ? 0 : (Number.isFinite(distToNext) ? distToNext : 0) + pathLength(route.slice(nextIdx));
  const total = pathLength(route);
  return {
    state: { route, nextIdx }, arrived, next, distToNext, remaining,
    bearingToNext: pos && next ? bearing(pos, next) : null,
    progress: total > 0 ? Math.max(0, Math.min(1, 1 - remaining / total)) : arrived ? 1 : 0
  };
}

/** Straight-line guidance to a single target (e.g. a LifeMap resource). */
export function guideToTarget(pos: LatLon | null, target: LatLon) {
  return { distance: pos ? haversine(pos, target) : NaN, bearing: pos ? bearing(pos, target) : null };
}
