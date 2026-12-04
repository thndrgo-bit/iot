import fs from "node:fs";
import path from "node:path";
import { computeTrust, canConfirm, canReport, deriveResource } from "../src/shared/trust";
import { config } from "../src/shared/config";
import type { Expedition, Report, Resource, RoutePoint, SyncResult, Verification, Entity } from "../src/shared/types";

// Reference implementation of the sync contract in docs/API.md.
// JSON-file storage is for prototyping; the game backend should use a real database.

interface Data {
  expeditions: Record<string, Expedition>;
  routePoints: Record<string, RoutePoint>;
  resources: Record<string, Resource>;
  verifications: Record<string, Verification>;
  reports: Record<string, Report>;
  ops: Record<string, SyncResult>; // idempotency: replaying an opId returns the stored result
}

const CELL = 0.1; // degrees — grid bucket index for bbox queries
const cellKey = (lat: number, lon: number) => `${Math.floor(lat / CELL)}:${Math.floor(lon / CELL)}`;
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown, max = 2000): v is string => typeof v === "string" && v.length <= max;
const validLatLon = (r: any) => isNum(r?.lat) && isNum(r?.lon) && Math.abs(r.lat) <= 90 && Math.abs(r.lon) <= 180;
const isId = (v: unknown) => isStr(v, 64) && /^[\w-]{6,64}$/.test(v as string);
const CATS = ["water", "shelter", "medical", "supplies", "danger"];
const REPORTS = ["nonexistent", "water_unavailable", "water_contaminated", "shelter_inaccessible", "hazard"];
const VERIFS = ["confirm", "condition_update", "observation"];

export class Store {
  data: Data;
  private grid = new Map<string, Set<string>>();
  private file: string;

  constructor(dir: string) {
    fs.mkdirSync(dir, { recursive: true });
    this.file = path.join(dir, "db.json");
    this.data = fs.existsSync(this.file) ? JSON.parse(fs.readFileSync(this.file, "utf8"))
      : { expeditions: {}, routePoints: {}, resources: {}, verifications: {}, reports: {}, ops: {} };
    for (const r of Object.values(this.data.resources)) this.index(r);
  }

  /** Atomic write (temp file + rename) — done before any response acknowledges data. */
  save() {
    const tmp = this.file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
  }

  private index(r: Resource) {
    for (const set of this.grid.values()) set.delete(r.id);
    const k = cellKey(r.lat, r.lon);
    if (!this.grid.has(k)) this.grid.set(k, new Set());
    this.grid.get(k)!.add(r.id);
  }

  private related(id: string) {
    return {
      v: Object.values(this.data.verifications).filter(v => v.resourceId === id),
      r: Object.values(this.data.reports).filter(r => r.resourceId === id)
    };
  }

  private refresh(id: string) {
    const res = this.data.resources[id]; if (!res) return;
    const { v, r } = this.related(id);
    Object.assign(res, deriveResource(res, v, r, Date.now(), config.trust), { updatedAt: Date.now() });
  }

  /** Re-evaluate time-based statuses (expiry) when resources are read. */
  private touchExpiry(res: Resource) {
    const { v, r } = this.related(res.id);
    const t = computeTrust(res, v, r, Date.now(), config.trust);
    if (t.trustStatus !== res.trustStatus) this.refresh(res.id);
  }

  applyOps(ops: { opId: string; entity: Entity; record: any; baseVersion: number | null }[]): SyncResult[] {
    const out: SyncResult[] = [];
    for (const op of ops) {
      if (!isId(op?.opId)) continue;
      const prior = this.data.ops[op.opId];
      if (prior) { out.push({ ...prior, status: prior.status === "applied" ? "duplicate" : prior.status }); continue; }
      const res = this.apply(op);
      if (!res) continue; // dependency missing: no answer, the client retries later
      if (res.status !== "conflict") this.data.ops[op.opId] = { opId: op.opId, status: res.status, error: res.error }; // conflicts may be retried with the same opId
      out.push(res);
    }
    this.save();
    return out;
  }

  private apply({ opId, entity, record: r, baseVersion }: { opId: string; entity: Entity; record: any; baseVersion: number | null }): SyncResult | null {
    const reject = (error: string): SyncResult => ({ opId, status: "rejected", error });
    if (!r || !isId(r.id)) return reject("Identifiant invalide.");
    const d = this.data;
    switch (entity) {
      case "expedition": {
        if (!isId(r.userId) || !isStr(r.name, 120) || !isNum(r.startedAt)) return reject("Expédition invalide.");
        const cur = d.expeditions[r.id];
        if (cur && cur.userId !== r.userId) return reject("Cette expédition appartient à un autre explorateur.");
        if (cur && cur.updatedAt > r.updatedAt) return { opId, status: "duplicate", record: cur };
        d.expeditions[r.id] = { ...r, syncStatus: "synced", isDemo: false };
        return { opId, status: "applied", record: d.expeditions[r.id] };
      }
      case "routePoint": {
        if (!validLatLon(r) || !isId(r.expeditionId) || !isNum(r.seq)) return reject("Point GPS invalide.");
        if (d.routePoints[r.id]) return { opId, status: "duplicate" };
        d.routePoints[r.id] = { ...r, syncStatus: "synced", isDemo: false };
        return { opId, status: "applied" };
      }
      case "resource": {
        if (!validLatLon(r) || !isStr(r.name, 80) || !r.name.trim() || !CATS.includes(r.category) || !isId(r.contributorId)) return reject("Ressource invalide.");
        if (r.photo && !(isStr(r.photo, 900_000) && r.photo.startsWith("data:image/"))) return reject("Photo invalide ou trop volumineuse.");
        const cur = d.resources[r.id];
        const editable = { name: r.name.trim(), category: r.category, subtype: String(r.subtype ?? ""), description: String(r.description ?? "").slice(0, 600), observations: String(r.observations ?? "").slice(0, 600), lat: r.lat, lon: r.lon, gpsAccuracy: isNum(r.gpsAccuracy) ? r.gpsAccuracy : null, condition: r.condition ?? "unknown", availability: r.availability ?? "unknown", observedAt: isNum(r.observedAt) ? r.observedAt : Date.now(), photo: r.photo ?? null };
        if (!cur) {
          d.resources[r.id] = { ...editable, id: r.id, contributorId: r.contributorId, contributorName: String(r.contributorName ?? "").slice(0, 40), createdAt: isNum(r.createdAt) ? r.createdAt : Date.now(), updatedAt: Date.now(), trustStatus: "UNVERIFIED", potability: "not_applicable", confirmations: 0, lastVerifiedAt: null, version: 1, syncStatus: "synced", isDemo: false } as Resource;
        } else {
          if (cur.contributorId !== r.contributorId) return reject("Seul l'auteur peut modifier la fiche.");
          if (baseVersion === null) return { opId, status: "duplicate", record: cur }; // creation replayed
          if (baseVersion !== cur.version) return { opId, status: "conflict", serverRecord: cur, error: "La fiche a été modifiée depuis votre version." };
          Object.assign(cur, editable, { version: cur.version + 1 });
        }
        this.refresh(r.id); this.index(d.resources[r.id]);
        return { opId, status: "applied", record: d.resources[r.id] };
      }
      case "verification": {
        if (!VERIFS.includes(r.type) || !isId(r.verifierId) || !isId(r.resourceId)) return reject("Vérification invalide.");
        if (d.verifications[r.id]) return { opId, status: "duplicate" };
        const res = d.resources[r.resourceId]; if (!res) return null;
        if (r.type === "confirm") { const c = canConfirm(res, this.related(res.id).v, r.verifierId); if (!c.ok) return reject(c.reason!); }
        d.verifications[r.id] = { ...r, observation: String(r.observation ?? "").slice(0, 600), createdAt: isNum(r.createdAt) ? r.createdAt : Date.now(), syncStatus: "synced", isDemo: false };
        this.refresh(res.id);
        return { opId, status: "applied", record: d.verifications[r.id] };
      }
      case "report": {
        if (!REPORTS.includes(r.type) || !isId(r.reporterId) || !isId(r.resourceId)) return reject("Signalement invalide.");
        if (d.reports[r.id]) return { opId, status: "duplicate" };
        const res = d.resources[r.resourceId]; if (!res) return null;
        const c = canReport(this.related(res.id).r, r.reporterId, r.type); if (!c.ok) return reject(c.reason!);
        d.reports[r.id] = { ...r, description: String(r.description ?? "").slice(0, 600), createdAt: isNum(r.createdAt) ? r.createdAt : Date.now(), syncStatus: "synced", isDemo: false };
        this.refresh(res.id);
        return { opId, status: "applied", record: d.reports[r.id] };
      }
      default: return reject("Entité inconnue.");
    }
  }

  resources(since: number, bbox: number[] | null) {
    let list: Resource[];
    if (bbox) {
      const [minLon, minLat, maxLon, maxLat] = bbox, ids = new Set<string>();
      for (let la = Math.floor(minLat / CELL); la <= Math.floor(maxLat / CELL); la++)
        for (let lo = Math.floor(minLon / CELL); lo <= Math.floor(maxLon / CELL); lo++)
          this.grid.get(`${la}:${lo}`)?.forEach(id => ids.add(id));
      list = [...ids].map(id => this.data.resources[id]).filter(r => r.lat >= minLat && r.lat <= maxLat && r.lon >= minLon && r.lon <= maxLon);
    } else list = Object.values(this.data.resources);
    list.forEach(r => this.touchExpiry(r));
    list = list.filter(r => r.updatedAt > since);
    const ids = new Set(list.map(r => r.id));
    return {
      resources: list,
      verifications: Object.values(this.data.verifications).filter(v => ids.has(v.resourceId)),
      reports: Object.values(this.data.reports).filter(r => ids.has(r.resourceId))
    };
  }
}
