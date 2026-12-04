import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { db } from "../../src/shared/db";
import { enqueue, runSync, resolveConflict } from "../../src/shared/sync";
import { connStore } from "../../src/shared/connectivity";
import type { Resource } from "../../src/shared/types";

const res = (over: Partial<Resource> = {}): Resource => ({ id: "res-00000001", contributorId: "u1", contributorName: "U", name: "Puits", category: "water", subtype: "well", description: "", observations: "", lat: 33, lon: 9, gpsAccuracy: 5, condition: "good", availability: "unknown", observedAt: 1, createdAt: 1, updatedAt: 1, trustStatus: "UNVERIFIED", potability: "unverified", confirmations: 0, lastVerifiedAt: null, photo: null, version: 0, syncStatus: "pending", isDemo: false, conflict: null, ...over });

type Handler = (url: string, body: any) => { status: number; json?: any } | "network-error";
let handler: Handler;
beforeEach(async () => {
  await Promise.all([db.resources.clear(), db.syncQueue.clear(), db.meta.clear(), db.verifications.clear(), db.reports.clear()]);
  connStore.state.browserOnline = true; connStore.state.forcedOffline = false; connStore.state.serverReachable = true;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: any) => {
    const out = handler(String(url), init?.body ? JSON.parse(init.body) : null);
    if (out === "network-error") throw new TypeError("Failed to fetch");
    return { ok: out.status < 400, status: out.status, json: async () => out.json };
  }));
});
const pull = { status: 200, json: { resources: [], verifications: [], reports: [], serverTime: 10 } };

describe("sync queue", () => {
  it("keeps local data and the queue when the network fails", async () => {
    handler = () => "network-error";
    await db.resources.put(res());
    await enqueue("resource", res());
    await runSync(true);
    expect(await db.syncQueue.count()).toBe(1);
    expect((await db.syncQueue.toArray())[0].attempts).toBeGreaterThan(0);
    expect((await db.resources.get("res-00000001"))!.syncStatus).toBe("pending");
  });
  it("marks synced and clears the queue only after acknowledgement", async () => {
    handler = (url, body) => url.endsWith("/sync") ? { status: 200, json: { results: body.ops.map((o: any) => ({ opId: o.opId, status: "applied", record: { ...o.record, version: 1, trustStatus: "UNVERIFIED", confirmations: 0, lastVerifiedAt: null, availability: "unknown", potability: "unverified" } })) } } : url.includes("/health") ? { status: 200, json: {} } : pull;
    await db.resources.put(res());
    await enqueue("resource", res());
    await runSync(true);
    expect(await db.syncQueue.count()).toBe(0);
    const r = await db.resources.get("res-00000001");
    expect(r!.syncStatus).toBe("synced"); expect(r!.version).toBe(1);
  });
  it("never sends demo data", async () => {
    await enqueue("resource", res({ isDemo: true }));
    expect(await db.syncQueue.count()).toBe(0);
  });
  it("coalesces repeated edits of one record into one op", async () => {
    handler = () => "network-error";
    await enqueue("resource", res({ name: "A" }));
    await enqueue("resource", res({ name: "B" }));
    const ops = await db.syncQueue.toArray();
    expect(ops).toHaveLength(1); expect((ops[0].record as any).name).toBe("B");
  });
  it("keeps both versions on conflict, then resolves on the user's choice", async () => {
    const server = res({ name: "Serveur", version: 3, syncStatus: "synced" });
    handler = (url, body) => url.endsWith("/sync") ? { status: 200, json: { results: body.ops.map((o: any) => ({ opId: o.opId, status: "conflict", serverRecord: server })) } } : pull;
    await db.resources.put(res({ name: "Local", version: 2 }));
    await enqueue("resource", res({ name: "Local", version: 2 }), 2);
    await runSync(true);
    let r = await db.resources.get("res-00000001");
    expect(r!.syncStatus).toBe("conflict"); expect(r!.name).toBe("Local"); expect(r!.conflict!.name).toBe("Serveur");
    expect(await db.syncQueue.count()).toBe(1);
    handler = () => "network-error";
    await resolveConflict("res-00000001", "mine");
    const op = (await db.syncQueue.toArray())[0];
    expect(op.status).toBe("pending"); expect(op.baseVersion).toBe(3);
    r = await db.resources.get("res-00000001");
    expect(r!.name).toBe("Local");
  });
  it("rejected ops keep the local record, flagged", async () => {
    handler = (url, body) => url.endsWith("/sync") ? { status: 200, json: { results: body.ops.map((o: any) => ({ opId: o.opId, status: "rejected", error: "Déjà confirmé" })) } } : pull;
    const v = { id: "ver-0000001", resourceId: "res-00000001", verifierId: "u2", verifierName: "V", type: "confirm" as const, lat: null, lon: null, gpsAccuracy: null, observation: "", condition: null, availability: null, createdAt: 1, syncStatus: "pending" as const, isDemo: false };
    await db.verifications.put(v);
    await enqueue("verification", v);
    await runSync(true);
    const saved = await db.verifications.get("ver-0000001");
    expect(saved!.syncStatus).toBe("rejected"); expect(saved!.syncError).toBe("Déjà confirmé");
    expect(await db.syncQueue.count()).toBe(0);
  });
  it("pulls new resources but never overwrites unsynced local edits", async () => {
    handler = (url) => url.endsWith("/sync") ? "network-error" : { status: 200, json: { resources: [res({ id: "res-00000002", name: "Nouveau", version: 1 }), res({ name: "Version serveur", version: 5, trustStatus: "VERIFIED" })], verifications: [], reports: [], serverTime: 99 } };
    await db.resources.put(res({ name: "Mon édition" }));
    await db.syncQueue.put({ id: "op-x", entity: "resource", recordId: "res-00000001", record: {}, baseVersion: 1, createdAt: 1, attempts: 0, nextAttemptAt: Date.now() + 1e9, status: "pending", lastError: null });
    await runSync();
    expect((await db.resources.get("res-00000002"))!.name).toBe("Nouveau");
    const mine = await db.resources.get("res-00000001");
    expect(mine!.name).toBe("Mon édition"); expect(mine!.trustStatus).toBe("VERIFIED");
  });
});
