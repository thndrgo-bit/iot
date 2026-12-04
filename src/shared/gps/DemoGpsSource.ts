import type { GpsSource, GpsFix, GpsErrorKind } from "./types";
import { bearing, haversine, offset, type LatLon } from "../geo";

/** DEMO ONLY — fictional positions in the Grand Erg Oriental, south-west of Douz. */
export const DEMO_START: LatLon = { lat: 33.4120, lon: 8.9550 };

/** Outbound demo route: a wandering walk south-west into the dunes. */
export function demoOutboundPath(): LatLon[] {
  const legs: [number, number][] = [[-60, -40], [-80, -20], [-40, -90], [-90, -60], [-30, -110], [-100, -30], [-70, -80], [-50, -120], [-110, -40], [-60, -70]];
  const pts = [DEMO_START];
  for (let rep = 0; rep < 3; rep++) for (const [n, e] of legs) pts.push(offset(pts[pts.length - 1], n, e));
  return pts;
}

/**
 * Replays a path at walking pace (accelerated ×6 for demos). The app can swap the path,
 * e.g. to follow the reversed route during a TrailBack demo, or pause the walker.
 */
export class DemoGpsSource implements GpsSource {
  readonly kind = "demo" as const;
  private timer: ReturnType<typeof setInterval> | null = null;
  private pos: LatLon;
  private path: LatLon[];
  private idx = 1;
  walking = true;
  stepM = 9; // metres per tick (≈ 1.5 m/s × 6)

  constructor(path = demoOutboundPath()) { this.path = path; this.pos = path[0]; }

  setPath(path: LatLon[], fromCurrent = true) {
    this.path = fromCurrent ? [this.pos, ...path] : path;
    if (!fromCurrent) this.pos = path[0];
    this.idx = 1;
  }

  start(onFix: (f: GpsFix) => void, _onError: (k: GpsErrorKind, m: string) => void) {
    let last: LatLon = this.pos;
    const emit = (heading: number | null) => onFix({
      lat: this.pos.lat, lon: this.pos.lon, alt: 60 + Math.random() * 4, accuracy: 4 + Math.random() * 6,
      heading, speed: this.walking ? 1.5 : 0, timestamp: Date.now(), source: "demo"
    });
    emit(null);
    this.timer = setInterval(() => {
      if (this.walking && this.idx < this.path.length) {
        let budget = this.stepM;
        while (budget > 0 && this.idx < this.path.length) {
          const target = this.path[this.idx], d = haversine(this.pos, target);
          if (d <= budget) { this.pos = target; budget -= d; this.idx++; }
          else { const f = budget / d; this.pos = { lat: this.pos.lat + (target.lat - this.pos.lat) * f, lon: this.pos.lon + (target.lon - this.pos.lon) * f }; budget = 0; }
        }
      }
      const moved = haversine(last, this.pos) > 0.5;
      emit(moved ? bearing(last, this.pos) : null);
      last = this.pos;
    }, 1000);
  }

  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
}
