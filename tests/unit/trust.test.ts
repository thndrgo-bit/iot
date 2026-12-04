import { describe, it, expect } from "vitest";
import { computeTrust, canConfirm, canReport, deriveResource } from "../../src/shared/trust";
import type { Report, Verification } from "../../src/shared/types";

const cfg = { communityConfirmedAt: 1, verifiedAt: 3, dangerReportsAt: 2, goneReportsAt: 3, expiryDays: 180, waterExpiryDays: 90 };
const DAY = 86_400_000, NOW = 1_800_000_000_000;
const res = (category: any = "shelter", ageDays = 1) => ({ contributorId: "author", category, createdAt: NOW - ageDays * DAY, availability: "unknown" as const, condition: "unknown" as const });
const v = (who: string, daysAgo = 1, type: Verification["type"] = "confirm", extra: Partial<Verification> = {}): Verification => ({ id: who + daysAgo + type, resourceId: "r", verifierId: who, verifierName: who, type, lat: null, lon: null, gpsAccuracy: null, observation: "", condition: null, availability: null, createdAt: NOW - daysAgo * DAY, syncStatus: "synced", isDemo: false, ...extra });
const rep = (who: string, type: Report["type"], daysAgo = 1): Report => ({ id: who + type, resourceId: "r", reporterId: who, reporterName: who, type, description: "", lat: null, lon: null, gpsAccuracy: null, createdAt: NOW - daysAgo * DAY, syncStatus: "synced", isDemo: false });

describe("trust status", () => {
  it("one contribution → UNVERIFIED", () => expect(computeTrust(res(), [], [], NOW, cfg).trustStatus).toBe("UNVERIFIED"));
  it("one independent confirmation → COMMUNITY_CONFIRMED", () => expect(computeTrust(res(), [v("a")], [], NOW, cfg).trustStatus).toBe("COMMUNITY_CONFIRMED"));
  it("three independent confirmations → VERIFIED", () => expect(computeTrust(res(), [v("a"), v("b"), v("c")], [], NOW, cfg).trustStatus).toBe("VERIFIED"));
  it("self-confirmations and repeated confirmations do not count", () => {
    const t = computeTrust(res(), [v("author"), v("a", 1), v("a", 2), v("a", 3)], [], NOW, cfg);
    expect(t.confirmations).toBe(1);
    expect(t.trustStatus).toBe("COMMUNITY_CONFIRMED");
  });
  it("conflicting reports → DISPUTED", () => expect(computeTrust(res(), [v("a")], [rep("b", "nonexistent")], NOW, cfg).trustStatus).toBe("DISPUTED"));
  it("a single safety report → DISPUTED with a warning", () => {
    const t = computeTrust(res("water"), [v("a")], [rep("b", "water_contaminated")], NOW, cfg);
    expect(t.trustStatus).toBe("DISPUTED"); expect(t.warnings.length).toBeGreaterThan(0);
  });
  it("independent safety reports → REPORTED_DANGEROUS", () => expect(computeTrust(res(), [v("a"), v("c"), v("d")], [rep("b", "hazard"), rep("e", "hazard")], NOW, cfg).trustStatus).toBe("REPORTED_DANGEROUS"));
  it("outdated information → EXPIRED (water expires sooner)", () => {
    expect(computeTrust(res("shelter", 200), [], [], NOW, cfg).trustStatus).toBe("EXPIRED");
    expect(computeTrust(res("water", 100), [], [], NOW, cfg).trustStatus).toBe("EXPIRED");
    expect(computeTrust(res("shelter", 100), [], [], NOW, cfg).trustStatus).toBe("UNVERIFIED");
    expect(computeTrust(res("water", 100), [v("a", 10)], [], NOW, cfg).trustStatus).toBe("COMMUNITY_CONFIRMED");
  });
  it("many 'gone' reports with no later confirmation → EXPIRED", () => {
    expect(computeTrust(res(), [v("a", 10)], [rep("b", "nonexistent", 3), rep("c", "nonexistent", 2), rep("d", "nonexistent", 1)], NOW, cfg).trustStatus).toBe("EXPIRED");
  });
  it("thresholds are configurable", () => expect(computeTrust(res(), [v("a"), v("b")], [], NOW, { ...cfg, verifiedAt: 2 }).trustStatus).toBe("VERIFIED"));
});

describe("availability and potability stay separate from existence", () => {
  it("water is never reported potable", () => {
    const t = computeTrust(res("water"), [v("a"), v("b"), v("c")], [], NOW, cfg);
    expect(t.trustStatus).toBe("VERIFIED");
    expect(t.potability).toBe("unverified");
    expect(computeTrust(res("shelter"), [], [], NOW, cfg).potability).toBe("not_applicable");
  });
  it("contamination report changes potability only for water", () => {
    expect(computeTrust(res("water"), [], [rep("b", "water_contaminated")], NOW, cfg).potability).toBe("contamination_reported");
  });
  it("latest availability statement wins", () => {
    const t = computeTrust(res("water"), [v("a", 5, "condition_update", { availability: "available" })], [rep("b", "water_unavailable", 1)], NOW, cfg);
    expect(t.availability).toBe("unavailable");
    const t2 = computeTrust(res("water"), [v("a", 1, "condition_update", { availability: "limited" })], [rep("b", "water_unavailable", 5)], NOW, cfg);
    expect(t2.availability).toBe("limited");
    // an unavailable water source still exists: trust is unaffected
    expect(t.trustStatus).toBe("UNVERIFIED");
  });
  it("deriveResource picks the latest condition", () => {
    const d = deriveResource(res(), [v("a", 3, "condition_update", { condition: "good" }), v("b", 1, "condition_update", { condition: "poor" })], [], NOW, cfg);
    expect(d.condition).toBe("poor");
  });
});

describe("guards", () => {
  it("prevents confirming your own contribution", () => expect(canConfirm({ contributorId: "me" }, [], "me").ok).toBe(false));
  it("prevents duplicate confirmations", () => {
    expect(canConfirm({ contributorId: "x" }, [v("me")], "me").ok).toBe(false);
    expect(canConfirm({ contributorId: "x" }, [v("me", 1, "observation")], "me").ok).toBe(true);
  });
  it("prevents duplicate reports of the same type", () => {
    expect(canReport([rep("me", "hazard")], "me", "hazard").ok).toBe(false);
    expect(canReport([rep("me", "hazard")], "me", "nonexistent").ok).toBe(true);
  });
});
