import { createStore, useStore } from "../shared/store";

export const NAV = [
  ["overview", "⌂", "Aperçu"], ["health", "♡", "Santé de l'explorateur"], ["bag", "▣", "SmartBag"],
  ["gps", "⌖", "GPS & PathMemory"],
  ["ai", "✧", "Desert AI"], ["alerts", "♟", "Alertes"], ["twin", "◉", "Digital Twin 3D"], ["ar", "⌖", "Vision AR"],
  ["hydration", "💧", "SmartHydration"], ["clothing", "♧", "SmartClothing"], ["rescue", "✚", "RescueLink"],
  ["weather", "☼", "DesertWeather"], ["companion", "🤖", "Desert Companion"]
] as const;
export type PageId = typeof NAV[number][0];

export const HEADINGS: Record<PageId, [string, string]> = {
  overview: ["Centre de contrôle", "Surveillance en temps réel de l'explorateur et de ses équipements"],
  health: ["Santé de l'explorateur", "Données biométriques simulées du SmartBand"],
  bag: ["SmartBag", "Ressources, énergie et capteurs embarqués"],
  gps: ["GPS & PathMemory AI", "Historique du trajet et guidage de retour"],
  ai: ["Desert AI", "Analyse des données et recommandations"],
  alerts: ["Centre des alertes", "Événements et notifications du système"],
  twin: ["Digital Twin 2040", "Représentation numérique de l'explorateur et de ses équipements"],
  ar: ["Vision AR", "Interface de navigation en réalité augmentée — concept"],
  hydration: ["SmartHydration", "Suivi intelligent des réserves d'eau"],
  clothing: ["SmartClothing", "Surveillance du confort thermique — concept"],
  rescue: ["RescueLink", "Centre de préparation aux situations d'urgence"],
  weather: ["DesertWeather AI", "Surveillance des conditions environnementales"],
  companion: ["Desert Companion", "Concept d'assistant robotique pour l'expédition"]
};

/** Explore and LifeMap live inside GPS & PathMemory AI; their links (#/explore, #/lifemap) jump to that section. */
const SECTIONS: Record<string, string> = { explore: "gps-explore", lifemap: "gps-lifemap" };

/** The site root (no hash, `#` or `#/`) is the landing page; any page or section link opens the dashboard. */
const fromHash = (): { page: PageId; section: string | null; landing: boolean } => {
  const id = location.hash.replace(/^#\/?/, "");
  if (!id) return { page: "overview", section: null, landing: true };
  if (id in SECTIONS) return { page: "gps", section: SECTIONS[id], landing: false };
  return { page: id in HEADINGS ? id as PageId : "overview", section: null, landing: false };
};

// Hash-based page state (#/gps) so a reload stays on the same page — no router dependency.
// `section` asks the page to scroll to one of its parts; `seq` re-triggers it for repeat requests.
export const navStore = createStore({ ...fromHash(), seq: 0 });
export const useNav = () => useStore(navStore);
export function go(page: string) {
  const section = SECTIONS[page] ?? null;
  const target = section ? "gps" : page;
  if (!(target in HEADINGS)) return;
  const fromLanding = navStore.state.landing;
  Object.assign(navStore.state, { page: target as PageId, section, landing: false, seq: navStore.state.seq + 1 }); navStore.emit();
  // Leaving the landing page adds a history entry, so the browser's Back button returns to it.
  if (location.hash !== "#/" + page) history[fromLanding ? "pushState" : "replaceState"](null, "", "#/" + page);
  if (!section) window.scrollTo({ top: 0 });
}
export function goLanding() {
  Object.assign(navStore.state, { landing: true, section: null, seq: navStore.state.seq + 1 }); navStore.emit();
  history.pushState(null, "", "#/");
  window.scrollTo({ top: 0 });
}
const sync = () => { Object.assign(navStore.state, fromHash(), { seq: navStore.state.seq + 1 }); navStore.emit(); };
window.addEventListener("hashchange", sync);
window.addEventListener("popstate", sync);
