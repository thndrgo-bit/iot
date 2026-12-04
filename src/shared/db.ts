import Dexie, { type Table } from "dexie";
import type { Expedition, RoutePoint, Resource, Verification, Report, SyncOp } from "./types";

/** All structured offline data. Browser storage can be evicted: export routes (GPX/JSON) for real backups. */
export class DesertGuardDB extends Dexie {
  expeditions!: Table<Expedition, string>;
  routePoints!: Table<RoutePoint, string>;
  resources!: Table<Resource, string>;
  verifications!: Table<Verification, string>;
  reports!: Table<Report, string>;
  syncQueue!: Table<SyncOp, string>;
  meta!: Table<{ key: string; value: unknown }, string>;

  constructor(name = "desert-guard") {
    super(name);
    this.version(1).stores({
      expeditions: "id, status, startedAt, isDemo, syncStatus",
      routePoints: "id, [expeditionId+seq], expeditionId, syncStatus",
      resources: "id, category, trustStatus, isDemo, syncStatus, updatedAt",
      verifications: "id, resourceId, [resourceId+verifierId], verifierId, syncStatus",
      reports: "id, resourceId, reporterId, syncStatus",
      syncQueue: "id, entity, recordId, status, createdAt, nextAttemptAt",
      meta: "key"
    });
  }
}

export const db = new DesertGuardDB();

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return row ? (row.value as T) : fallback;
}
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value });

/** Ask the browser not to evict our data under storage pressure (best effort). */
export async function requestPersistentStorage(): Promise<boolean> {
  try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; }
}
