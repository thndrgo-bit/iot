import { db } from "../shared/db";
import { config } from "../shared/config";
import { getIdentity } from "../shared/identity";
import { offset } from "../shared/geo";
import { deriveResource } from "../shared/trust";
import { DEMO_START } from "../shared/gps/DemoGpsSource";
import type { Category, Report, Resource, Verification } from "../shared/types";

// DEMONSTRATION DATA — every place, person and observation below is fictional.
const DAY = 86_400_000;
const P = (n: number, e: number) => offset(DEMO_START, n, e);
const U = (i: number) => ({ id: "demo-user-" + i, name: ["Amel (démo)", "Yassine (démo)", "Sarra (démo)", "Karim (démo)", "Nour (démo)"][i - 1] });

type Seed = { key: string; name: string; category: Category; subtype: string; at: { lat: number; lon: number }; description: string; ageDays: number; by: number | "me"; confirms?: [number, number][]; reports?: [number, Report["type"], number][]; condition?: Resource["condition"] };
const SEEDS: Seed[] = [
  { key: "1", name: "Puits de Bir Rmal (fictif)", category: "water", subtype: "well", at: P(-350, -420), description: "Puits maçonné, seau et corde sur place.", ageDays: 40, by: 1, confirms: [[2, 20], [3, 12], [4, 3]], condition: "good" },
  { key: "2", name: "Source d'Aïn Zahra (fictive)", category: "water", subtype: "spring", at: P(-900, -1300), description: "Petite source au pied d'une dune rocheuse.", ageDays: 15, by: 2, confirms: [[1, 4]] },
  { key: "3", name: "Réservoir de la piste Est (fictif)", category: "water", subtype: "reservoir", at: P(250, 600), description: "Citerne en béton, couvercle métallique.", ageDays: 30, by: 3, confirms: [[1, 20]], reports: [[4, "water_contaminated", 2], [5, "water_contaminated", 1]] },
  { key: "4", name: "Oasis de Ksar Ghilane Sud (fictive)", category: "water", subtype: "oasis", at: P(-1800, -600), description: "Palmeraie avec bassin.", ageDays: 220, by: 4, confirms: [[5, 210]] },
  { key: "5", name: "Abri en pierre du col (fictif)", category: "shelter", subtype: "emergency", at: P(-600, -1500), description: "Abri bas, protège du vent de sable.", ageDays: 25, by: 5, confirms: [[1, 10]], reports: [[2, "nonexistent", 5]] },
  { key: "6", name: "Campement de repos (fictif)", category: "shelter", subtype: "rest", at: P(400, -300), description: "Zone plate abritée derrière une dune fixée.", ageDays: 3, by: "me" },
  { key: "7", name: "Poste de premiers secours (fictif)", category: "medical", subtype: "firstaid", at: P(900, 300), description: "Trousse de secours scellée dans un coffre.", ageDays: 12, by: 2, confirms: [[3, 9], [5, 2], [1, 1]], condition: "good" },
  { key: "8", name: "Station de carburant mobile (fictive)", category: "supplies", subtype: "fuel", at: P(1200, 900), description: "Passage d'un camion-citerne le jeudi.", ageDays: 6, by: 1 },
  { key: "9", name: "Dunes instables (fictif)", category: "danger", subtype: "area", at: P(-1100, -200), description: "Pentes raides, ensablement fréquent des véhicules.", ageDays: 8, by: 3, confirms: [[4, 6]], reports: [[1, "hazard", 5], [2, "hazard", 2]] },
  { key: "10", name: "Piste coupée par l'oued (fictif)", category: "danger", subtype: "blocked", at: P(-200, 1100), description: "Ravinement après les pluies.", ageDays: 2, by: 4 }
];

export async function seedDemoResources() {
  if (await db.resources.get("demo-res-1")) return;
  const now = Date.now(), me = getIdentity();
  for (const s of SEEDS) {
    const id = "demo-res-" + s.key;
    const author = s.by === "me" ? { id: me.id, name: me.name } : U(s.by);
    const verifs: Verification[] = (s.confirms ?? []).map(([u, d], i) => ({ id: `${id}-v${i}`, resourceId: id, verifierId: U(u).id, verifierName: U(u).name, type: "confirm", lat: s.at.lat, lon: s.at.lon, gpsAccuracy: 6, observation: "Constaté sur place (démo).", condition: null, availability: null, createdAt: now - d * DAY, syncStatus: "local", isDemo: true }));
    const reports: Report[] = (s.reports ?? []).map(([u, type, d], i) => ({ id: `${id}-r${i}`, resourceId: id, reporterId: U(u).id, reporterName: U(u).name, type, description: "Signalement fictif de démonstration.", lat: null, lon: null, gpsAccuracy: null, createdAt: now - d * DAY, syncStatus: "local", isDemo: true }));
    const base: Resource = {
      id, contributorId: author.id, contributorName: author.name, name: s.name, category: s.category, subtype: s.subtype,
      description: s.description, observations: "", lat: s.at.lat, lon: s.at.lon, gpsAccuracy: 8,
      condition: s.condition ?? "unknown", availability: "unknown", observedAt: now - s.ageDays * DAY, createdAt: now - s.ageDays * DAY, updatedAt: now - s.ageDays * DAY,
      trustStatus: "UNVERIFIED", potability: "not_applicable", confirmations: 0, lastVerifiedAt: null, photo: null, version: 0, syncStatus: "local", isDemo: true, conflict: null
    };
    await db.transaction("rw", db.resources, db.verifications, db.reports, async () => {
      await db.resources.put({ ...base, ...deriveResource(base, verifs, reports, now, config.trust) });
      await db.verifications.bulkPut(verifs);
      await db.reports.bulkPut(reports);
    });
  }
}
