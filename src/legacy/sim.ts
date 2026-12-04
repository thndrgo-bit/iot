// Port of the original single-file simulation (state S, derive, simulate, alerts).
// Every legacy panel reads from S; nothing is read back from the page.
// Real sensors replace simulate() by calling window.DesertGuard.ingest().
import { createStore, useStore } from "../shared/store";
import { toast } from "../shared/toast";

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const fmt = (n: number, d = 1) => n.toFixed(d).replace(".", ",");
export const r = Math.round;

export type Env = { scenario: "normal" | "heat" | "storm"; temp: number; wind: number; dust: string; uv: number; humidity: number; visibility: string };
export const ENV_NORMAL: Env = { scenario: "normal", temp: 43, wind: 18, dust: "Faible", uv: 11, humidity: 18, visibility: "Bonne · 8 km" };
export const ENV_HEAT: Env = { ...ENV_NORMAL, scenario: "heat", temp: 49, uv: 12, humidity: 10 };
export const ENV_STORM: Env = { scenario: "storm", temp: 47, wind: 58, dust: "Élevée", uv: 12, humidity: 12, visibility: "Réduite · 1 km" };

export type AlertType = "ok" | "warn" | "critical";
export type Alert = { title: string; detail: string; type: AlertType; time: string };

const initial = () => ({
  heart: 82, heartBase: 82, heartRange: 24,
  heartHistory: [79, 80, 81, 80, 82, 83, 81, 80, 82, 84, 83, 82, 81, 80, 82, 83, 84, 82, 81, 83, 82, 81, 82, 82],
  heartScenario: "Scénario : activité légère",
  heartUpdated: "À l’instant",
  skin: 36.5, water: 65, battery: 92, solar: 78, distance: 4.8,
  env: { ...ENV_NORMAL } as Env,
  offline: false, gpsRecording: true, gpsExtraPoints: 0, waterAlertLevel: 0, cooling: false,
  gpsRecordState: "PathMemory conserve les points localement dans cette démonstration. Le trajet réel nécessite un GPS connecté.",
  ar: { enabled: false, offline: false, step: 0, battery: 78 },
  robot: { active: false, charge: 86, loadKg: 4.5 },
  rescue: { active: false },
  alerts: [
    { title: "Température élevée", detail: "Température extérieure : 43 °C", type: "warn", time: "09:25" },
    { title: "Synchronisation réussie", detail: "Données locales enregistrées", type: "ok", time: "09:10" }
  ] as Alert[],
  alertFilter: "all" as "all" | AlertType
});

export type SimState = ReturnType<typeof initial>;
export const simStore = createStore<SimState>(initial());
export const S = simStore.state;
export const useSim = () => useStore(simStore);

export const gpsPointCount = () => 125 + Math.floor((S.distance - 4.8) * 25) + S.gpsExtraPoints;

/** Values computed from S, shared by every panel so they cannot disagree. */
export function derive() {
  const t = S.env.temp;
  const heatLevel = t >= 47 ? "critical" : t >= 38 ? "high" : "normal";
  const waterLevel = S.water < 10 ? "critical" : S.water < 25 ? "low" : "ok";
  const score = r(clamp((t - 35) * 4 + (t >= 47 ? 22 : 0) + (waterLevel !== "ok" ? 15 : 0), 5, 95));
  return { t, heatLevel, waterLevel, score };
}

const nowHM = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function addAlert(title: string, detail: string, type: AlertType = "warn") {
  if (type !== "ok" && /critique|urgence|SOS|tempête/i.test(title + " " + detail)) type = "critical";
  S.alerts.unshift({ title, detail, type, time: nowHM() });
  simStore.emit();
}

function checkThresholds() {
  const level = S.water < 10 ? 2 : S.water < 25 ? 1 : 0;
  if (level > S.waterAlertLevel) {
    if (level === 2) addAlert("Réserve d'eau critique", "Réserve simulée : " + r(S.water) + " %");
    else addAlert("Réserve d'eau basse", "La réserve simulée est passée sous le seuil de 25 %.");
  }
  S.waterAlertLevel = level;
}

function pushHeart(v: number) { S.heartHistory.push(r(v)); if (S.heartHistory.length > 24) S.heartHistory.shift(); }

function simulate() {
  const d = derive();
  const target = S.heartBase + (d.heatLevel === "critical" ? 14 : 0);
  S.heart = clamp(S.heart + clamp((target - S.heart) * .16 + (Math.random() - .5) * 1.1, -1.4, 1.4), 68, 112);
  pushHeart(S.heart);
  const skinTarget = 36.5 + (S.env.temp - 43) * .06 + (S.heart - 82) * .01;
  S.skin += (skinTarget - S.skin) * .2 + (Math.random() - .5) * .02;
  S.water = Math.max(0, S.water - .04);
  S.battery = Math.max(30, S.battery - .02);
  S.solar = clamp(S.solar + (Math.random() - .48) * .6, 50, 100);
  if (S.gpsRecording) S.distance += .002;
}

export function update() {
  S.heartUpdated = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  checkThresholds();
  simStore.emit();
}

// ---------- Scenario actions (change S, then update) ----------
export const actions = {
  returnHome() { toast("PathMemory AI : parcours enregistré affiché. Vérifiez le terrain avant tout déplacement."); addAlert("Guidage de retour demandé", "Consultation du parcours mémorisé", "ok"); },
  simulateHeat() { S.env = { ...ENV_HEAT }; addAlert("Température critique", "Température extérieure simulée : 49 °C"); update(); toast("Alerte : température critique simulée."); },
  simulateSOS() { addAlert("SOS simulé", "Demande d'assistance créée — aucune transmission réelle"); toast("Mode SOS de démonstration activé. Aucun appel réel n'est envoyé."); },
  offlineMode() { S.offline = true; addAlert("Perte de connexion", "Mode hors ligne activé, stockage local maintenu"); update(); toast("Mode hors ligne : les données restent enregistrées localement."); },
  onlineMode() { S.offline = false; addAlert("Synchronisation réussie", "Les données locales sont prêtes à être synchronisées", "ok"); update(); toast("Connexion rétablie (simulation)."); },
  ackAlerts() { S.alerts = []; simStore.emit(); toast("Journal des alertes de démonstration marqué comme traité."); },
  setAlertFilter(f: SimState["alertFilter"]) { S.alertFilter = f; simStore.emit(); },
  setHeartRange(n: number) { S.heartRange = n; simStore.emit(); },
  heartWalk() { S.heartBase = 96; S.heartScenario = "Scénario : marche active (simulation)"; simStore.emit(); toast("Scénario de marche activé : évolution progressive simulée."); },
  heartRest() { S.heartBase = 78; S.heartScenario = "Scénario : repos (simulation)"; simStore.emit(); toast("Scénario de repos activé : évolution progressive simulée."); },
  gpsRecord() { S.gpsRecording = true; S.gpsExtraPoints++; S.gpsRecordState = "Nouveau point de démonstration ajouté à PathMemory."; simStore.emit(); toast("Point de parcours ajouté à la mémoire locale."); },
  gpsPause() { S.gpsRecording = !S.gpsRecording; S.gpsRecordState = S.gpsRecording ? "PathMemory reprend l’enregistrement simulé." : "Enregistrement suspendu. Les points déjà mémorisés sont conservés."; simStore.emit(); },
  gpsExport() {
    const summary = `DESERT GUARD 2040 — Résumé GPS\nDistance : ${fmt(S.distance)} km\nPoints mémorisés : ${gpsPointCount()}\nZone : Secteur Nord-Est\nDonnées fictives de démonstration.`;
    const blob = new Blob([summary], { type: "text/plain" }), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "parcours_pathmemory_demo.txt"; a.click(); URL.revokeObjectURL(url); toast("Résumé du parcours exporté.");
  },
  twinRefresh() { simStore.emit(); toast("Jumeau numérique actualisé avec les dernières données simulées."); },
  twinAlert() { addAlert("Anomalie du jumeau numérique", "Une variation de capteur a été simulée."); toast("Anomalie de démonstration détectée."); },
  arToggle() { S.ar.enabled = !S.ar.enabled; if (S.ar.enabled) S.ar.battery = Math.max(0, S.ar.battery - 1); simStore.emit(); toast(S.ar.enabled ? "Affichage AR activé (simulation)." : "Affichage AR désactivé."); },
  arNext() { S.ar.step = (S.ar.step + 1) % 3; simStore.emit(); toast("Indication de navigation modifiée."); },
  arOffline() { S.ar.offline = !S.ar.offline; simStore.emit(); toast(S.ar.offline ? "PathMemory local activé." : "Synchronisation simulée rétablie."); },
  arRecharge() { S.ar.battery = Math.min(100, S.ar.battery + 15); simStore.emit(); toast("Recharge de la visière simulée : +15 %."); },
  hydrationUse() { S.water = Math.max(0, S.water - 8); update(); toast("Consommation d'eau simulée."); },
  hydrationFill() { S.water = 100; update(); toast("Réserve réinitialisée à 100 % (simulation)."); },
  coolingToggle() { S.cooling = !S.cooling; simStore.emit(); toast("Mode textile conceptuel mis à jour."); },
  rescueSOS() { S.rescue.active = true; addAlert("RescueLink : SOS simulé", "Demande d'assistance préparée localement — aucune transmission réelle."); toast("SOS de démonstration préparé."); },
  rescueCancel() { S.rescue.active = false; simStore.emit(); toast("Simulation SOS annulée."); },
  weatherStorm() { S.env = { ...ENV_STORM }; addAlert("Tempête de sable simulée", "Vent et poussière élevés dans le scénario de démonstration."); update(); toast("Scénario de tempête activé."); },
  weatherNormal() { S.env = { ...ENV_NORMAL }; update(); toast("Conditions météo normales restaurées (simulation)."); },
  weatherRefresh() { S.env = { ...ENV_NORMAL, temp: 42 + Math.floor(Math.random() * 5), wind: 15 + Math.floor(Math.random() * 15) }; update(); toast("Scénario météo actualisé (données fictives)."); },
  robotToggle() { if (S.robot.charge < 10) { toast("Batterie trop faible dans cette simulation."); return; } S.robot.active = !S.robot.active; simStore.emit(); toast(S.robot.active ? "Compagnon activé : mission d'accompagnement simulée." : "Compagnon remis en veille."); },
  robotReturn() { S.robot.active = false; simStore.emit(); toast("Compagnon remis en veille."); },
  robotRecharge() { S.robot.charge = Math.min(100, S.robot.charge + 18); simStore.emit(); toast("Recharge solaire simulée : +18 %."); },
  robotDrain() { S.robot.charge = Math.max(0, S.robot.charge - 12); if (S.robot.charge < 10 && S.robot.active) { S.robot.active = false; addAlert("Compagnon arrêté", "Batterie du robot trop faible — retour en veille."); } simStore.emit(); toast("Consommation énergétique simulée : -12 %."); },
  robotLoad() { S.robot.loadKg = Math.min(12, S.robot.loadKg + 1.5); simStore.emit(); toast("Charge ajoutée au robot (simulation)."); },
  robotUnload() { S.robot.loadKg = Math.max(0, S.robot.loadKg - 1.5); simStore.emit(); toast("Charge retirée du robot (simulation)."); }
};

// ---------- Entry point for real sensors ----------
// A BLE/LoRa/MQTT bridge calls DesertGuard.stopSimulation() once, then
// DesertGuard.ingest({heart:91,skin:36.8,water:52,battery:80,solar:70,temp:44}) for each reading.
let simTimer: ReturnType<typeof setInterval> | null = null;
export function startSimulation() {
  if (simTimer) return;
  simTimer = setInterval(() => { simulate(); update(); }, 2500);
  (window as any).DesertGuard = {
    state: S,
    stopSimulation() { if (simTimer) clearInterval(simTimer); simTimer = null; },
    ingest(reading: Record<string, unknown>) {
      const ok = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
      if (ok(reading.heart, 25, 230)) { S.heart = reading.heart; pushHeart(S.heart); }
      if (ok(reading.skin, 30, 43)) S.skin = reading.skin;
      if (ok(reading.water, 0, 100)) S.water = reading.water;
      if (ok(reading.battery, 0, 100)) S.battery = reading.battery;
      if (ok(reading.solar, 0, 100)) S.solar = reading.solar;
      if (ok(reading.temp, -20, 70)) S.env = { ...S.env, temp: reading.temp };
      update();
    }
  };
}
