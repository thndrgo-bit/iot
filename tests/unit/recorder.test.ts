import { describe, it, expect } from "vitest";
import { shouldRecord } from "../../src/explore/routeRecorder";
import { offset } from "../../src/shared/geo";
import type { GpsFix } from "../../src/shared/gps/types";

const cfg = { minDistanceM: 5, maxIntervalMs: 60_000, rejectAccuracyM: 100, flagAccuracyM: 30 };
const base = { lat: 33.4, lon: 8.95 };
const fix = (p = base, t = 1_000_000, accuracy: number | null = 5): GpsFix => ({ ...p, alt: null, accuracy, heading: null, speed: null, timestamp: t, source: "browser" });

describe("shouldRecord", () => {
  it("keeps the first point", () => expect(shouldRecord(null, fix(), cfg).keep).toBe(true));
  it("rejects very inaccurate fixes", () => expect(shouldRecord(null, fix(base, 1, 150), cfg).keep).toBe(false));
  it("flags low accuracy but keeps it", () => { const d = shouldRecord(null, fix(base, 1, 50), cfg); expect(d.keep).toBe(true); expect(d.lowAccuracy).toBe(true); });
  it("ignores duplicates and jitter", () => {
    const last = { ...base, timestamp: 1_000_000 };
    expect(shouldRecord(last, fix(base, 1_001_000), cfg).keep).toBe(false);
    expect(shouldRecord(last, fix(offset(base, 2, 0), 1_002_000), cfg).keep).toBe(false);
    expect(shouldRecord(last, fix(offset(base, 10, 0), 1_000_000), cfg).keep).toBe(false); // same timestamp
  });
  it("keeps real movement, scaled by accuracy", () => {
    const last = { ...base, timestamp: 1_000_000 };
    expect(shouldRecord(last, fix(offset(base, 6, 0), 1_005_000), cfg).keep).toBe(true);
    expect(shouldRecord(last, fix(offset(base, 8, 0), 1_005_000, 20), cfg).keep).toBe(false); // 8 m < 20/2
  });
  it("keeps a periodic point when moving slowly", () => {
    const last = { ...base, timestamp: 1_000_000 };
    expect(shouldRecord(last, fix(offset(base, 1, 0), 1_061_000), cfg).keep).toBe(true);
  });
});
