import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store } from "../../server/store";

let store: Store, dir: string;
const R = (over: any = {}) => ({ id: "res-00000001", contributorId: "user-aaaaaa", contributorName: "A", name: "Puits", category: "water", subtype: "well", description: "", observations: "", lat: 33.4, lon: 8.95, gpsAccuracy: 5, condition: "good", availability: "available", observedAt: 1, createdAt: Date.now(), updatedAt: Date.now(), photo: null, version: 0, ...over });
const V = (id: string, who: string, type = "confirm") => ({ id, resourceId: "res-00000001", verifierId: who, verifierName: who, type, lat: null, lon: null, gpsAccuracy: null, observation: "", condition: null, availability: null, createdAt: Date.now() });
let n = 0;
const op = (entity: any, record: any, baseVersion: number | null = null) => ({ opId: "op-" + String(++n).padStart(8, "0"), entity, record, baseVersion });

beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "dg-")); store = new Store(dir); });

describe("server sync rules", () => {
  it("creates a resource as UNVERIFIED, v1, and persists to disk", () => {
    const [r] = store.applyOps([op("resource", R())]);
    expect(r.status).toBe("applied");
    expect((r.record as any).trustStatus).toBe("UNVERIFIED");
    expect((r.record as any).version).toBe(1);
    expect((r.record as any).potability).toBe("unverified");
    expect(new Store(dir).data.resources["res-00000001"]).toBeTruthy();
  });
  it("is idempotent by opId", () => {
    const o = op("resource", R());
    expect(store.applyOps([o])[0].status).toBe("applied");
    expect(store.applyOps([o])[0].status).toBe("duplicate");
  });
  it("counts independent confirmations and rejects self / duplicate confirmations", () => {
    store.applyOps([op("resource", R())]);
    expect(store.applyOps([op("verification", V("ver-0000001", "user-aaaaaa"))])[0]).toMatchObject({ status: "rejected" });
    expect(store.applyOps([op("verification", V("ver-0000002", "user-bbbbbb"))])[0].status).toBe("applied");
    expect(store.data.resources["res-00000001"].trustStatus).toBe("COMMUNITY_CONFIRMED");
    expect(store.applyOps([op("verification", V("ver-0000003", "user-bbbbbb"))])[0]).toMatchObject({ status: "rejected" });
    store.applyOps([op("verification", V("ver-0000004", "user-cccccc")), op("verification", V("ver-0000005", "user-dddddd"))]);
    expect(store.data.resources["res-00000001"].trustStatus).toBe("VERIFIED");
    expect(store.data.resources["res-00000001"].confirmations).toBe(3);
  });
  it("detects edit conflicts instead of overwriting", () => {
    store.applyOps([op("resource", R())]);
    expect(store.applyOps([op("resource", R({ name: "Puits A" }), 1)])[0].status).toBe("applied"); // v1 → v2
    const c = store.applyOps([op("resource", R({ name: "Puits B" }), 1)])[0]; // stale base
    expect(c.status).toBe("conflict");
    expect((c.serverRecord as any).name).toBe("Puits A");
    expect(store.data.resources["res-00000001"].name).toBe("Puits A");
  });
  it("only the contributor can edit", () => {
    store.applyOps([op("resource", R())]);
    expect(store.applyOps([op("resource", R({ contributorId: "user-zzzzzz" }), 1)])[0].status).toBe("rejected");
  });
  it("defers verifications whose resource has not arrived yet", () => {
    expect(store.applyOps([op("verification", V("ver-0000009", "user-bbbbbb"))])).toHaveLength(0);
  });
  it("reports drive DISPUTED / REPORTED_DANGEROUS and are append-only", () => {
    store.applyOps([op("resource", R())]);
    const rep = (id: string, who: string, type: string) => op("report", { id, resourceId: "res-00000001", reporterId: who, reporterName: who, type, description: "", lat: null, lon: null, gpsAccuracy: null, createdAt: Date.now() });
    store.applyOps([rep("rep-0000001", "user-bbbbbb", "water_contaminated")]);
    expect(store.data.resources["res-00000001"].trustStatus).toBe("DISPUTED");
    expect(store.applyOps([rep("rep-0000002", "user-bbbbbb", "water_contaminated")])[0].status).toBe("rejected");
    store.applyOps([rep("rep-0000003", "user-cccccc", "water_contaminated")]);
    expect(store.data.resources["res-00000001"].trustStatus).toBe("REPORTED_DANGEROUS");
    expect(store.data.resources["res-00000001"].potability).toBe("contamination_reported");
    expect(Object.keys(store.data.reports)).toHaveLength(2);
  });
  it("validates input", () => {
    expect(store.applyOps([op("resource", R({ lat: 120 }))])[0].status).toBe("rejected");
    expect(store.applyOps([op("resource", R({ name: "" }))])[0].status).toBe("rejected");
    expect(store.applyOps([op("resource", R({ category: "lava" }))])[0].status).toBe("rejected");
  });
  it("answers bbox and since queries from the grid index", () => {
    store.applyOps([op("resource", R()), op("resource", R({ id: "res-00000002", lat: 10, lon: 10 }))]);
    expect(store.resources(0, [8.9, 33.3, 9.0, 33.5]).resources.map(r => r.id)).toEqual(["res-00000001"]);
    expect(store.resources(Date.now() + 1000, null).resources).toHaveLength(0);
  });
});
