// Pure trust rules, shared by the browser and the server so both always agree.
// Three separate concepts are kept apart on purpose:
//   1. existence      → trustStatus
//   2. availability   → availability
//   3. potability     → potability (water only; never "potable")
import type { Availability, Potability, Report, Resource, TrustStatus, Verification } from "./types";
import type { TrustConfig } from "./config";

const DAY = 86_400_000;
const SAFETY: Report["type"][] = ["water_contaminated", "hazard"];

export interface TrustResult {
  trustStatus: TrustStatus; confirmations: number; lastVerifiedAt: number | null;
  availability: Availability; potability: Potability; warnings: string[];
}

type R = Pick<Resource, "contributorId" | "category" | "createdAt" | "availability">;

export function computeTrust(res: R, verifs: Verification[], reports: Report[], now: number, cfg: TrustConfig): TrustResult {
  const warnings: string[] = [];
  // Independent confirmations: one per person, never the contributor.
  const confirms = verifs.filter(v => v.type === "confirm" && v.verifierId !== res.contributorId);
  const confirmers = new Set(confirms.map(v => v.verifierId));
  const lastVerifiedAt = confirms.length ? Math.max(...confirms.map(v => v.createdAt)) : null;

  const distinct = (types: Report["type"][]) => new Set(reports.filter(r => types.includes(r.type)).map(r => r.reporterId));
  const safetyReporters = distinct(SAFETY);
  const goneReports = reports.filter(r => r.type === "nonexistent");
  const goneReporters = new Set(goneReports.map(r => r.reporterId));
  const lastGone = goneReports.length ? Math.max(...goneReports.map(r => r.createdAt)) : null;
  const confirmedSinceGone = lastGone !== null && confirms.some(v => v.createdAt > lastGone);

  // ---- Existence / trust ----
  let trustStatus: TrustStatus;
  const ref = lastVerifiedAt ?? res.createdAt;
  const expiryDays = res.category === "water" ? cfg.waterExpiryDays : cfg.expiryDays;
  if (safetyReporters.size >= cfg.dangerReportsAt) {
    trustStatus = "REPORTED_DANGEROUS";
  } else if (goneReporters.size >= cfg.goneReportsAt && !confirmedSinceGone) {
    trustStatus = "EXPIRED"; warnings.push("Plusieurs explorateurs signalent que cette ressource n'existe plus.");
  } else if (goneReporters.size > 0 || safetyReporters.size > 0) {
    trustStatus = "DISPUTED";
    if (safetyReporters.size) warnings.push("Un problème de sécurité a été signalé — en attente d'autres témoignages.");
    if (goneReporters.size) warnings.push("Des signalements contradictoires existent sur l'existence de cette ressource.");
  } else if (now - ref > expiryDays * DAY) {
    trustStatus = "EXPIRED"; warnings.push(`Aucune confirmation depuis plus de ${expiryDays} jours.`);
  } else if (confirmers.size >= cfg.verifiedAt) {
    trustStatus = "VERIFIED";
  } else if (confirmers.size >= cfg.communityConfirmedAt) {
    trustStatus = "COMMUNITY_CONFIRMED";
  } else {
    trustStatus = "UNVERIFIED";
  }

  // ---- Availability: the most recent statement wins ----
  type Ev = { at: number; a: Availability };
  const events: Ev[] = [
    ...verifs.filter(v => v.availability).map(v => ({ at: v.createdAt, a: v.availability as Availability })),
    ...reports.filter(r => r.type === "water_unavailable" || r.type === "shelter_inaccessible").map(r => ({ at: r.createdAt, a: "unavailable" as Availability }))
  ].sort((x, y) => y.at - x.at);
  const availability = events[0]?.a ?? res.availability ?? "unknown";

  // ---- Potability: water only, and never asserted as safe ----
  const potability: Potability = res.category !== "water" ? "not_applicable"
    : reports.some(r => r.type === "water_contaminated") ? "contamination_reported" : "unverified";

  return { trustStatus, confirmations: confirmers.size, lastVerifiedAt, availability, potability, warnings };
}

/** Can this user add an independent confirmation? Enforced in the UI and on the server. */
export function canConfirm(res: Pick<Resource, "contributorId">, verifs: Verification[], userId: string): { ok: boolean; reason?: string } {
  if (res.contributorId === userId) return { ok: false, reason: "Vous ne pouvez pas confirmer votre propre contribution." };
  if (verifs.some(v => v.type === "confirm" && v.verifierId === userId)) return { ok: false, reason: "Vous avez déjà confirmé cette ressource." };
  return { ok: true };
}

/** Same rule for reports: one report of a given type per person. */
export function canReport(reports: Report[], userId: string, type: Report["type"]): { ok: boolean; reason?: string } {
  if (reports.some(r => r.reporterId === userId && r.type === type)) return { ok: false, reason: "Vous avez déjà fait ce signalement." };
  return { ok: true };
}

/** Every derived field of a resource, recomputed from its full history. Used by client and server. */
export function deriveResource<T extends R & { condition: Resource["condition"] }>(res: T, verifs: Verification[], reports: Report[], now: number, cfg: TrustConfig) {
  const t = computeTrust(res, verifs, reports, now, cfg);
  const lastCond = verifs.filter(v => v.condition).sort((a, b) => b.createdAt - a.createdAt)[0];
  return {
    trustStatus: t.trustStatus, confirmations: t.confirmations, lastVerifiedAt: t.lastVerifiedAt,
    availability: t.availability, potability: t.potability, condition: lastCond?.condition ?? res.condition
  };
}
