import { describe, it, expect } from "vitest";
import { startTrailBack, guide, guideToTarget } from "../../src/explore/trailBack";
import { offset, pathLength, haversine } from "../../src/shared/geo";

const start = { lat: 33.4, lon: 8.95 };
// 11 points, 50 m apart, heading north
const route = Array.from({ length: 11 }, (_, i) => offset(start, i * 50, 0));
const end = route[route.length - 1];

describe("TrailBack", () => {
  it("reverses the route so the start comes last", () => {
    const s = startTrailBack(route, end);
    expect(s.route[0]).toEqual(end);
    expect(s.route[s.route.length - 1]).toEqual(start);
  });
  it("snaps to the nearest point and advances past it when standing on it", () => {
    const s = startTrailBack(route, end);
    const g = guide(s, end, 5, 15);
    expect(g.state.nextIdx).toBe(1);
    expect(g.distToNext).toBeCloseTo(50, 0);
    expect(Math.abs(g.remaining - 500)).toBeLessThan(5); // offset() is approximate
    expect(g.bearingToNext).toBeCloseTo(180, 0);
    expect(g.arrived).toBe(false);
  });
  it("updates guidance as the explorer moves and never goes backwards", () => {
    let s = startTrailBack(route, end);
    s = guide(s, end, 5, 15).state;
    const mid = offset(start, 248, 0); // near point index 5 (250 m)
    const g = guide(s, mid, 5, 15);
    expect(g.state.nextIdx).toBe(6); // reversed index of the 200 m point
    expect(g.remaining).toBeCloseTo(248, 0);
    const back = guide(g.state, end, 5, 15); // walking back towards the end must not rewind
    expect(back.state.nextIdx).toBe(6);
  });
  it("skips ahead on shortcuts and reports arrival", () => {
    let s = startTrailBack(route, end);
    const g = guide(s, offset(start, 3, 0), 5, 15);
    expect(g.arrived).toBe(true);
    expect(g.remaining).toBe(0);
    expect(g.progress).toBe(1);
    s = g.state; expect(s.nextIdx).toBe(route.length);
  });
  it("uses GPS accuracy as the arrival radius when larger", () => {
    const s = startTrailBack(route, end);
    const g = guide({ ...s, nextIdx: 1 }, offset(route[9], -20, 0), 25, 15);
    expect(g.state.nextIdx).toBe(2);
  });
  it("snaps from off-route to the nearest recorded point", () => {
    const off = offset(route[3], 0, 200);
    const s = startTrailBack(route, off);
    expect(s.route[s.nextIdx]).toEqual(route[3]);
    const g = guide(s, off, 5, 15);
    expect(g.remaining).toBeCloseTo(haversine(off, route[3]) + pathLength(route.slice(0, 4)), 0);
  });
  it("handles unknown position", () => {
    const g = guide(startTrailBack(route, null), null, null, 15);
    expect(Number.isNaN(g.distToNext)).toBe(true);
    expect(g.bearingToNext).toBeNull();
    expect(guideToTarget(null, start).bearing).toBeNull();
  });
});
