import { db } from "../shared/db";
import { config } from "../shared/config";
import { uuid } from "../shared/ids";
import { getIdentity } from "../shared/identity";
import { enqueue } from "../shared/sync";
import { gpsStore } from "../shared/gps/gps";
import { demoStore } from "../shared/demo";
import { canConfirm, canReport, deriveResource } from "../shared/trust";
import type { Availability, Category, Condition, Report, ReportType, Resource, Verification } from "../shared/types";

export interface ResourceInput {
  name: string; category: Category; subtype: string; description: string; observations: string;
  lat: number; lon: number; gpsAccuracy: number | null; condition: Condition; availability: Availability;
  observedAt: number; photo: string | null;
}

export function validateResource(i: ResourceInput): string | null {
  if (!i.name.trim()) return "Le nom est obligatoire.";
  if (!Number.isFinite(i.lat) || Math.abs(i.lat) > 90) return "Latitude invalide (−90 à 90).";
  if (!Number.isFinite(i.lon) || Math.abs(i.lon) > 180) return "Longitude invalide (−180 à 180).";
  return null;
}

/** Proximity evidence: the verifier's position at the time — never proof the resource exists. */
function proximity() {
  const f = gpsStore.state.lastFix;
  if (!f || Date.now() - f.timestamp > 60_000) return { lat: null, lon: null, gpsAccuracy: null };
  return { lat: f.lat, lon: f.lon, gpsAccuracy: f.accuracy };
}

/** Recompute the local trust estimate. The server recomputes too and is authoritative once synced. */
export async function recompute(resourceId: string) {
  const res = await db.resources.get(resourceId); if (!res) return;
  const [v, r] = await Promise.all([db.verifications.where("resourceId").equals(resourceId).toArray(), db.reports.where("resourceId").equals(resourceId).toArray()]);
  await db.resources.update(resourceId, deriveResource(res, v, r, Date.now(), config.trust));
}

export async function addResource(input: ResourceInput): Promise<Resource> {
  const err = validateResource(input); if (err) throw new Error(err);
  const me = getIdentity(), now = Date.now(), isDemo = demoStore.state.on;
  const res: Resource = {
    ...input, name: input.name.trim(), id: uuid(), contributorId: me.id, contributorName: me.name,
    createdAt: now, updatedAt: now, trustStatus: "UNVERIFIED", confirmations: 0, lastVerifiedAt: null,
    potability: input.category === "water" ? "unverified" : "not_applicable",
    version: 0, syncStatus: isDemo ? "local" : "pending", isDemo, conflict: null
  };
  await db.resources.put(res);        // saved locally first — no Internet required
  await enqueue("resource", res, null);
  return res;
}

/** Edit by the contributor. Sent with the version it was based on, so the server can detect conflicts. */
export async function editResource(id: string, input: ResourceInput) {
  const err = validateResource(input); if (err) throw new Error(err);
  const cur = await db.resources.get(id); if (!cur) throw new Error("Ressource introuvable.");
  if (cur.contributorId !== getIdentity().id) throw new Error("Seul l'auteur peut modifier la fiche. Utilisez « Mettre à jour l'état ».");
  const next: Resource = { ...cur, ...input, name: input.name.trim(), updatedAt: Date.now(), syncStatus: cur.isDemo ? "local" : "pending" };
  await db.resources.put(next);
  await enqueue("resource", next, cur.version);
  await recompute(id);
}

export async function confirmResource(res: Resource, observation = "") {
  const me = getIdentity();
  const verifs = await db.verifications.where("resourceId").equals(res.id).toArray();
  const check = canConfirm(res, verifs, me.id);
  if (!check.ok) throw new Error(check.reason);
  await addVerification(res, { type: "confirm", observation, condition: null, availability: null });
}

export async function addVerification(res: Resource, v: Pick<Verification, "type" | "observation" | "condition" | "availability">) {
  const me = getIdentity();
  const rec: Verification = { id: uuid(), resourceId: res.id, verifierId: me.id, verifierName: me.name, ...v, ...proximity(), createdAt: Date.now(), syncStatus: res.isDemo ? "local" : "pending", isDemo: res.isDemo };
  await db.verifications.put(rec);
  await enqueue("verification", rec);
  await recompute(res.id);
  return rec;
}

export async function reportResource(res: Resource, type: ReportType, description: string) {
  const me = getIdentity();
  const reports = await db.reports.where("resourceId").equals(res.id).toArray();
  const check = canReport(reports, me.id, type);
  if (!check.ok) throw new Error(check.reason);
  const rec: Report = { id: uuid(), resourceId: res.id, reporterId: me.id, reporterName: me.name, type, description, ...proximity(), createdAt: Date.now(), syncStatus: res.isDemo ? "local" : "pending", isDemo: res.isDemo };
  await db.reports.put(rec);
  await enqueue("report", rec);
  await recompute(res.id);
  return rec;
}

/** Resize a photo to ≤1280 px JPEG so it stays small enough for offline storage and sync. */
export async function compressPhoto(file: File, maxSide = 1280, quality = .72): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error("Image illisible")); i.src = url; });
    const k = Math.min(1, maxSide / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    let out = c.toDataURL("image/jpeg", quality);
    if (out.length > 450_000 && maxSide > 640) out = await compressPhoto(file, 800, .65);
    return out;
  } finally { URL.revokeObjectURL(url); }
}
