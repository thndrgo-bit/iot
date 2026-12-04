import type { Availability, Category, Condition, Potability, ReportType, TrustStatus } from "../shared/types";

export const CATEGORIES: Record<Category, { label: string; icon: string; color: string; subtypes: [string, string][] }> = {
  water: { label: "Eau", icon: "💧", color: "#35b9f5", subtypes: [["well", "Puits"], ["spring", "Source naturelle"], ["reservoir", "Réservoir d'eau"], ["oasis", "Oasis"]] },
  shelter: { label: "Abris", icon: "⛺", color: "#C6AB80", subtypes: [["emergency", "Abri d'urgence"], ["rest", "Lieu de repos sûr"], ["protected", "Zone protégée"]] },
  medical: { label: "Médical", icon: "✚", color: "#42d58a", subtypes: [["assistance", "Assistance médicale"], ["station", "Poste d'urgence"], ["firstaid", "Premiers secours"]] },
  supplies: { label: "Ravitaillement", icon: "⛽", color: "#f6b94b", subtypes: [["fuel", "Carburant"], ["food", "Nourriture"], ["essentials", "Fournitures essentielles"]] },
  danger: { label: "Dangers", icon: "⚠", color: "#ff5d61", subtypes: [["area", "Zone dangereuse"], ["blocked", "Passage impraticable"], ["hazard", "Danger signalé"]] }
};
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];
export const subtypeLabel = (c: Category, s: string) => CATEGORIES[c].subtypes.find(x => x[0] === s)?.[1] ?? s;

export const TRUST: Record<TrustStatus, { label: string; color: string; help: string }> = {
  UNVERIFIED: { label: "Non vérifiée", color: "#9aaac0", help: "Une seule contribution, aucune confirmation indépendante." },
  COMMUNITY_CONFIRMED: { label: "Confirmée par la communauté", color: "#35b9f5", help: "Au moins une confirmation indépendante." },
  VERIFIED: { label: "Vérifiée", color: "#42d58a", help: "Plusieurs confirmations indépendantes récentes." },
  EXPIRED: { label: "Expirée", color: "#b58cff", help: "Informations anciennes ou ressource probablement disparue." },
  DISPUTED: { label: "Contestée", color: "#ff913d", help: "Des signalements contradictoires existent." },
  REPORTED_DANGEROUS: { label: "Signalée dangereuse", color: "#ff5d61", help: "Plusieurs explorateurs ont signalé un problème de sécurité." }
};

export const AVAILABILITY: Record<Availability, [string, string]> = { available: ["Disponible", "var(--green)"], limited: ["Limitée", "var(--orange)"], unavailable: ["Indisponible", "var(--red)"], unknown: ["Inconnue", "var(--muted)"] };
export const CONDITION: Record<Condition, string> = { good: "Bon état", fair: "État moyen", poor: "Mauvais état", unknown: "Inconnu" };
export const POTABILITY: Record<Potability, [string, string]> = { unverified: ["Non vérifiée — traitez toujours l'eau", "var(--orange)"], contamination_reported: ["Contamination signalée", "var(--red)"], not_applicable: ["Non applicable", "var(--muted)"] };

export const REPORT_TYPES: Record<ReportType, { label: string; only?: Category }> = {
  nonexistent: { label: "La ressource n'existe pas / plus" },
  water_unavailable: { label: "Source d'eau indisponible (à sec)", only: "water" },
  water_contaminated: { label: "Eau potentiellement contaminée", only: "water" },
  shelter_inaccessible: { label: "Abri inaccessible", only: "shelter" },
  hazard: { label: "Danger sur place" }
};

export const POTABILITY_NOTICE = "La confirmation communautaire ne garantit jamais que l'eau est potable — filtrez et traitez toujours l'eau avant de la boire.";
