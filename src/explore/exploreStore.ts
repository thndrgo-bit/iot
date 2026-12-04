import { createStore, useStore } from "../shared/store";
import { getPoints } from "./expeditionService";
import { startTrailBack, type TrailBackState } from "./trailBack";
import { gpsStore, getDemoSource } from "../shared/gps/gps";

export interface Target { lat: number; lon: number; name: string; resourceId: string }

// UI state for the Explore page. TrailBack progress is persisted so a reload keeps guiding.
export const exploreStore = createStore({
  view: "live" as "live" | "trailback" | "inspect",
  inspectId: null as string | null,
  trailExpId: null as string | null,
  trail: null as TrailBackState | null,
  target: null as Target | null,
  follow: true
});
export const useExplore = () => useStore(exploreStore);

const KEY = "dg.trailback";
export function persistTrail() {
  const s = exploreStore.state;
  if (s.view === "trailback" && s.trailExpId && s.trail) localStorage.setItem(KEY, JSON.stringify({ id: s.trailExpId, nextIdx: s.trail.nextIdx }));
  else localStorage.removeItem(KEY);
}

export async function activateTrailBack(expeditionId: string): Promise<boolean> {
  const pts = await getPoints(expeditionId);
  if (pts.length < 2) return false;
  const pos = gpsStore.state.lastFix;
  const s = exploreStore.state;
  s.trail = startTrailBack(pts, pos ? { lat: pos.lat, lon: pos.lon } : null);
  s.trailExpId = expeditionId; s.view = "trailback"; s.target = null;
  // DEMO: make the simulated walker follow the way back.
  getDemoSource()?.setPath(s.trail.route.slice(s.trail.nextIdx));
  persistTrail(); exploreStore.emit();
  return true;
}

export function exitTrailBack() {
  const s = exploreStore.state;
  s.view = "live"; s.trail = null; s.trailExpId = null;
  persistTrail(); exploreStore.emit();
}

export async function restoreTrailBack() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!saved?.id) return;
    const pts = await getPoints(saved.id);
    if (pts.length < 2) return;
    const s = exploreStore.state;
    s.trail = { route: [...pts].reverse().map(p => ({ lat: p.lat, lon: p.lon })), nextIdx: saved.nextIdx };
    s.trailExpId = saved.id; s.view = "trailback";
    exploreStore.emit();
  } catch { localStorage.removeItem(KEY); }
}

export function navigateTo(t: Target) {
  const s = exploreStore.state;
  s.target = t; s.view = "live"; s.trail = null; s.trailExpId = null;
  persistTrail(); exploreStore.emit();
}
