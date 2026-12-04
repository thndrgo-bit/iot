import { describe, it, expect } from "vitest";
import { haversine, bearing, pathLength, cardinal, offset, formatDistance } from "../../src/shared/geo";

describe("geo", () => {
  it("haversine matches known distances", () => {
    // Paris → London ≈ 343.5 km
    expect(haversine({ lat: 48.8566, lon: 2.3522 }, { lat: 51.5074, lon: -0.1278 }) / 1000).toBeCloseTo(343.5, 0);
    // 1° of latitude ≈ 111.2 km
    expect(haversine({ lat: 33, lon: 9 }, { lat: 34, lon: 9 }) / 1000).toBeCloseTo(111.2, 0);
    expect(haversine({ lat: 33, lon: 9 }, { lat: 33, lon: 9 })).toBe(0);
  });
  it("bearing gives cardinal directions", () => {
    const o = { lat: 33, lon: 9 };
    expect(bearing(o, { lat: 34, lon: 9 })).toBeCloseTo(0, 1);
    expect(bearing(o, { lat: 33, lon: 10 })).toBeCloseTo(89.7, 0);
    expect(bearing(o, { lat: 32, lon: 9 })).toBeCloseTo(180, 1);
    expect(cardinal(45)).toBe("NE"); expect(cardinal(270)).toBe("O"); expect(cardinal(359)).toBe("N");
  });
  it("offset + pathLength are consistent", () => {
    const a = { lat: 33.4, lon: 8.95 }, b = offset(a, 100, 0), c = offset(b, 0, 100);
    expect(haversine(a, b)).toBeCloseTo(100, 0);
    expect(pathLength([a, b, c])).toBeCloseTo(200, 0);
    expect(formatDistance(850)).toBe("850 m");
    expect(formatDistance(1234)).toBe("1,23 km");
  });
});
