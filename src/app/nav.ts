import { createStore, useStore } from "../shared/store";

export const NAV = [
  ["overview", "⌂", "Aperçu"], ["health", "♡", "Santé de l'explorateur"], ["bag", "▣", "SmartBag"],
  ["gps", "⌖", "GPS & PathMemory"], ["explore", "⚑", "Explore"], ["lifemap", "✦", "LifeMap"],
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
  explore: ["Explore", "Suivi d'expédition hors ligne et retour TrailBack"],
  lifemap: ["LifeMap", "Carte collaborative des ressources vitales du désert"],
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

const fromHash = (): PageId => {
  const id = location.hash.replace(/^#\/?/, "") as PageId;
  return id in HEADINGS ? id : "overview";
};

// Hash-based page state (#/explore) so a reload stays on the same page — no router dependency.
export const navStore = createStore({ page: fromHash() });
export const useNav = () => useStore(navStore);
export function go(page: string) {
  if (!(page in HEADINGS)) return;
  navStore.state.page = page as PageId; navStore.emit();
  if (location.hash !== "#/" + page) history.replaceState(null, "", "#/" + page);
  window.scrollTo({ top: 0 });
}
window.addEventListener("hashchange", () => { navStore.state.page = fromHash(); navStore.emit(); });
