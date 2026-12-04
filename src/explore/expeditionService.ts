import { db } from "../shared/db";
import { config } from "../shared/config";
import { uuid } from "../shared/ids";
import { getIdentity } from "../shared/identity";
import { haversine } from "../shared/geo";
import { enqueue } from "../shared/sync";
import { onFix, gpsStore, startGps } from "../shared/gps/gps";
import { createStore, useStore } from "../shared/store";
import { demoStore } from "../shared/demo";
import { shouldRecord, type LastKept } from "./routeRecorder";
import type { Expedition, RoutePoint } from "../shared/types";
import type { ImportedPoint } from "./gpx";
import type { GpsFix } from "../shared/gps/types";

// The active expedition lives in IndexedDB; this store only mirrors which one is active,
// so a page reload or crash resumes the same expedition.
export const recStore = createStore({ activeId: null as string | null, lastReason: "" });
export const useRecorder = () => useStore(recStore);

let last: LastKept | null = null;
let writing = Promise.resolve();

export async function loadActive() {
  const active = await db.expeditions.where("status").anyOf("recording", "paused").last();
  recStore.state.activeId = active?.id ?? null;
  if (active) {
    const lp = await db.routePoints.where("[expeditionId+seq]").between([active.id, -Infinity], [active.id, Infinity]).last();
    last = lp ? { lat: lp.lat, lon: lp.lon, timestamp: lp.timestamp } : null;
  }
  recStore.emit();
}

async function save(exp: Expedition) {
  exp.updatedAt = Date.now();
  exp.syncStatus = exp.isDemo ? "local" : "pending";
  await db.expeditions.put(exp);
  await enqueue("expedition", exp);
}

/**
 * Every write (start, status changes, GPS fixes) goes through one queue, in order.
 * Otherwise a fix arriving while START is still saving would be dropped.
 */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const p = writing.then(fn);
  writing = p.then(() => undefined, e => { console.error("expedition write", e); });
  return p;
}

export const startExpedition = (name: string) => serial(() => doStart(name));

async function doStart(name: string) {
  const fix = gpsStore.state.lastFix;
  const me = getIdentity();
  const exp: Expedition = {
    id: uuid(), userId: me.id, name: name.trim() || "Expédition du " + new Date().toLocaleDateString("fr-FR"),
    startedAt: Date.now(), endedAt: null, updatedAt: Date.now(), status: "recording", totalDistance: 0, pointCount: 0,
    startLat: null, startLon: null, source: gpsStore.state.mode, syncStatus: "pending", isDemo: demoStore.state.on
  };
  await save(exp);
  last = null;
  recStore.state.activeId = exp.id; recStore.emit();
  // Record the initial coordinates immediately when a fix is available.
  if (fix && Date.now() - fix.timestamp < config.gps.lostAfterMs) await record({ ...fix, timestamp: Math.max(fix.timestamp, exp.startedAt) });
  return (await db.expeditions.get(exp.id)) ?? exp; // fresh copy: record() wrote the start point
}

async function setStatus(status: Expedition["status"]) {
  const id = recStore.state.activeId; if (!id) return;
  const exp = await db.expeditions.get(id); if (!exp) return;
  exp.status = status;
  if (status === "completed") { exp.endedAt = Date.now(); recStore.state.activeId = null; last = null; }
  await save(exp);
  recStore.emit();
}
export const pauseExpedition = () => serial(() => setStatus("paused"));
export const resumeExpedition = () => serial(() => setStatus("recording"));
export const stopExpedition = () => serial(() => setStatus("completed"));

async function record(fix: GpsFix) {
  const id = recStore.state.activeId; if (!id) return;
  const exp = await db.expeditions.get(id);
  if (!exp || exp.status !== "recording") return;
  const decision = shouldRecord(last, fix, config.recorder);
  recStore.state.lastReason = decision.reason;
  if (!decision.keep) { recStore.emit(); return; }
  const pt: RoutePoint = {
    id: uuid(), expeditionId: id, seq: exp.pointCount, lat: fix.lat, lon: fix.lon, alt: fix.alt, accuracy: fix.accuracy,
    timestamp: fix.timestamp, lowAccuracy: decision.lowAccuracy, syncStatus: exp.isDemo ? "local" : "pending", isDemo: exp.isDemo
  };
  if (last) exp.totalDistance += haversine(last, pt);
  if (exp.pointCount === 0) { exp.startLat = pt.lat; exp.startLon = pt.lon; }
  exp.pointCount++;
  last = { lat: pt.lat, lon: pt.lon, timestamp: pt.timestamp };
  // Saved immediately: a crash or refresh never loses more than the current fix.
  await db.transaction("rw", db.routePoints, db.expeditions, async () => { await db.routePoints.put(pt); await db.expeditions.put({ ...exp, updatedAt: Date.now(), syncStatus: exp.isDemo ? "local" : "pending" }); });
  await enqueue("routePoint", pt);
  await enqueue("expedition", exp);
  recStore.emit();
}

export async function getPoints(expeditionId: string) {
  return db.routePoints.where("[expeditionId+seq]").between([expeditionId, -Infinity], [expeditionId, Infinity]).toArray();
}

/** Import a route from the backpack's microSD card as a completed expedition. */
export async function importRoute(name: string, pts: ImportedPoint[]) {
  if (pts.length < 1) throw new Error("Aucun point GPS valide dans ce fichier.");
  const me = getIdentity(), id = uuid();
  pts.sort((a, b) => a.timestamp - b.timestamp);
  let dist = 0;
  const rows: RoutePoint[] = pts.map((p, i) => {
    if (i) dist += haversine(pts[i - 1], p);
    return { id: uuid(), expeditionId: id, seq: i, ...p, lowAccuracy: (p.accuracy ?? 0) > config.recorder.flagAccuracyM, syncStatus: "pending", isDemo: false };
  });
  const exp: Expedition = { id, userId: me.id, name: name + " (import)", startedAt: pts[0].timestamp, endedAt: pts[pts.length - 1].timestamp, updatedAt: Date.now(), status: "completed", totalDistance: dist, pointCount: rows.length, startLat: pts[0].lat, startLon: pts[0].lon, source: "import", syncStatus: "pending", isDemo: false };
  await db.transaction("rw", db.expeditions, db.routePoints, async () => { await db.expeditions.put(exp); await db.routePoints.bulkPut(rows); });
  await enqueue("expedition", exp);
  for (const r of rows) await enqueue("routePoint", r);
  return exp;
}

let started = false;
export function startRecorder() {
  if (started) return; started = true;
  void loadActive().then(() => { if (recStore.state.activeId) startGps(); });
  // Serialise writes so seq numbers stay strictly ordered.
  onFix(fix => { void serial(() => record(fix)); });
}
