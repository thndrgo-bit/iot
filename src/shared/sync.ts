// Offline-first sync. Every local write is saved first, then queued here.
// Rules: nothing local is ever deleted; a record becomes "synced" only after the
// server acknowledges it; conflicts are kept side by side for the user to resolve.
import { db, getMeta, setMeta } from "./db";
import { config } from "./config";
import { uuid } from "./ids";
import { canSync, checkServer, connStore, onReconnect } from "./connectivity";
import type { Entity, Expedition, Report, Resource, RoutePoint, SyncOp, SyncResult, Verification } from "./types";

const TABLE = { expedition: "expeditions", routePoint: "routePoints", resource: "resources", verification: "verifications", report: "reports" } as const;
const tableOf = (e: Entity) => (db as any)[TABLE[e]];

/** Strip local-only fields before sending a record. */
function wire(entity: Entity, rec: any) {
  const { syncStatus, isDemo, syncError, conflict, ...rest } = rec;
  void syncStatus; void isDemo; void syncError; void conflict; void entity;
  return rest;
}

export async function enqueue(entity: Entity, record: { id: string; isDemo: boolean }, baseVersion: number | null = null) {
  if (record.isDemo) return; // demo data never leaves the device
  // Coalesce: one pending op per record is enough; it always carries the latest copy.
  const existing = await db.syncQueue.where("recordId").equals(record.id).filter(o => o.status === "pending").first();
  if (existing) {
    await db.syncQueue.update(existing.id, { record: wire(entity, record) });
  } else {
    await db.syncQueue.put({ id: uuid(), entity, recordId: record.id, record: wire(entity, record), baseVersion, createdAt: Date.now(), attempts: 0, nextAttemptAt: 0, status: "pending", lastError: null });
  }
  await refreshPending();
  void runSync();
}

export async function refreshPending() {
  connStore.state.pending = await db.syncQueue.count();
  connStore.emit();
}

let running: Promise<void> | null = null;
export function runSync(force = false): Promise<void> {
  if (running) return running;
  running = (async () => {
    try {
      if (!canSync()) { if (!(await checkServer())) return; }
      connStore.state.syncing = true; connStore.emit();
      await pushQueue(force);
      await pullResources();
      connStore.state.lastSyncAt = Date.now(); connStore.state.lastError = null;
    } catch (e) {
      connStore.state.lastError = (e as Error).message;
    } finally {
      connStore.state.syncing = false; running = null;
      await refreshPending();
    }
  })();
  return running;
}

async function pushQueue(force: boolean) {
  const now = Date.now();
  for (;;) {
    const ops = await db.syncQueue.orderBy("createdAt")
      .filter(o => o.status === "pending" && (force || o.nextAttemptAt <= now))
      .limit(config.sync.batchSize).toArray();
    if (!ops.length) return;
    let results: SyncResult[];
    try {
      const res = await fetch(config.apiBase + "/sync", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ops: ops.map(o => ({ opId: o.id, entity: o.entity, record: o.record, baseVersion: o.baseVersion })) })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      results = (await res.json()).results;
    } catch (e) {
      // Keep everything; back off exponentially (max 10 min).
      await db.transaction("rw", db.syncQueue, async () => {
        for (const o of ops) {
          const attempts = o.attempts + 1;
          await db.syncQueue.update(o.id, { attempts, lastError: (e as Error).message, nextAttemptAt: Date.now() + Math.min(600_000, 2000 * 2 ** attempts) });
        }
      });
      throw e;
    }
    await applyResults(ops, results);
  }
}

async function applyResults(ops: SyncOp[], results: SyncResult[]) {
  const byId = new Map(results.map(r => [r.opId, r]));
  await db.transaction("rw", [db.syncQueue, db.expeditions, db.routePoints, db.resources, db.verifications, db.reports], async () => {
    for (const op of ops) {
      const r = byId.get(op.id);
      if (!r) continue; // server did not answer for this op: retry later
      const table = tableOf(op.entity);
      const local = await table.get(op.recordId);
      // The record may have been edited again while this op was in flight (enqueue coalesces
      // into the same op). Then the server has an older copy: keep the op and resend it.
      const current = await db.syncQueue.get(op.id);
      const changed = !!current && JSON.stringify(current.record) !== JSON.stringify(op.record);
      if (r.status === "applied" || r.status === "duplicate") {
        const serverVersion = (r.record as Resource | undefined)?.version ?? null;
        if (changed) {
          await db.syncQueue.update(op.id, { baseVersion: serverVersion ?? op.baseVersion, attempts: 0, nextAttemptAt: 0 });
          if (op.entity === "resource" && serverVersion !== null) await table.update(op.recordId, { version: serverVersion });
          continue;
        }
        if (local) {
          const patch: any = { syncStatus: "synced", syncError: undefined };
          if (op.entity === "resource" && r.record) Object.assign(patch, serverDerived(r.record as Resource));
          await table.update(op.recordId, patch);
        }
        await db.syncQueue.delete(op.id);
      } else if (r.status === "conflict") {
        await db.syncQueue.update(op.id, { status: "conflict", lastError: r.error ?? "Conflit" });
        if (local) await table.update(op.recordId, { syncStatus: "conflict", conflict: r.serverRecord ?? null });
      } else {
        // Rejected by the server's rules (e.g. duplicate confirmation): keep the local record, flag it.
        if (local) await table.update(op.recordId, { syncStatus: "rejected", syncError: r.error ?? "Refusé par le serveur" });
        await db.syncQueue.delete(op.id);
      }
    }
  });
}

/** Fields the server is authoritative for (it sees every explorer's confirmations). */
const serverDerived = (s: Resource) => ({ version: s.version, trustStatus: s.trustStatus, confirmations: s.confirmations, lastVerifiedAt: s.lastVerifiedAt, availability: s.availability, potability: s.potability });

async function pullResources() {
  const since = await getMeta<number>("lastPull", 0);
  const res = await fetch(`${config.apiBase}/resources?since=${since}`, { cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data: { resources: Resource[]; verifications: Verification[]; reports: Report[]; serverTime: number } = await res.json();
  await db.transaction("rw", [db.resources, db.verifications, db.reports, db.syncQueue], async () => {
    for (const s of data.resources) {
      const local = await db.resources.get(s.id);
      const hasPending = await db.syncQueue.where("recordId").equals(s.id).count();
      if (local && hasPending) {
        // Local edits not yet accepted: never overwrite. Server-derived trust can still be refreshed.
        if (local.syncStatus !== "conflict") await db.resources.update(s.id, serverDerived(s));
        continue;
      }
      await db.resources.put({ ...s, syncStatus: "synced", isDemo: false, conflict: null });
    }
    for (const v of data.verifications) if (!(await db.verifications.get(v.id))) await db.verifications.put({ ...v, syncStatus: "synced", isDemo: false });
    for (const r of data.reports) if (!(await db.reports.get(r.id))) await db.reports.put({ ...r, syncStatus: "synced", isDemo: false });
  });
  await setMeta("lastPull", data.serverTime);
}

/** Conflict resolution, chosen by the user. */
export async function resolveConflict(resourceId: string, keep: "mine" | "server") {
  const local = await db.resources.get(resourceId);
  if (!local?.conflict) return;
  const server = local.conflict;
  const op = await db.syncQueue.where("recordId").equals(resourceId).filter(o => o.status === "conflict").first();
  if (keep === "server") {
    await db.resources.put({ ...server, syncStatus: "synced", isDemo: false, conflict: null });
    if (op) await db.syncQueue.delete(op.id);
  } else {
    const mine = { ...local, version: server.version, conflict: null, syncStatus: "pending" as const, updatedAt: Date.now() };
    await db.resources.put(mine);
    if (op) await db.syncQueue.update(op.id, { status: "pending", baseVersion: server.version, record: wire("resource", mine), attempts: 0, nextAttemptAt: 0 });
  }
  await refreshPending();
  void runSync(true);
}

let started = false;
export function startSync() {
  if (started) return; started = true;
  onReconnect(() => void runSync(true));
  setInterval(() => void runSync(), config.sync.intervalMs);
  void refreshPending().then(() => runSync());
}

export type { Expedition, RoutePoint };
