import { useEffect, useState } from "react";
import { useConnectivity, setForcedOffline } from "./connectivity";
import { useGps } from "./gps/gps";
import { useDemo, setDemo } from "./demo";
import { runSync } from "./sync";
import { toast } from "./toast";
import { formatCoord } from "./geo";

export function useNow(everyMs = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), everyMs); return () => clearInterval(t); }, [everyMs]);
  return now;
}

const ago = (ms: number) => ms < 60_000 ? `il y a ${Math.max(1, Math.round(ms / 1000))} s` : `il y a ${Math.round(ms / 60_000)} min`;

/** GPS and Internet are shown separately: GPS works with no Internet at all. */
export function StatusPills() {
  const gps = useGps(), net = useConnectivity(), demo = useDemo();
  const now = useNow();
  const fixAge = gps.lastFix ? now - gps.lastFix.timestamp : null;
  const gpsPill: [string, string] =
    gps.status === "fix" ? ["green", `● GPS disponible · ±${Math.round(gps.lastFix?.accuracy ?? 0)} m`] :
    gps.status === "searching" ? ["orange", "◌ GPS : recherche du signal…"] :
    gps.status === "lost" ? ["orange", `● GPS perdu · dernière position ${fixAge !== null ? ago(fixAge) : ""}`] :
    gps.status === "denied" ? ["red", "● GPS refusé par le navigateur"] :
    gps.status === "unsupported" ? ["red", "● GPS non pris en charge"] :
    gps.status === "error" ? ["red", "● GPS indisponible"] : ["", "○ GPS inactif"];
  const online = net.browserOnline && !net.forcedOffline;
  return (
    <div className="dg-status-row">
      {demo.on && <span className="pill demo">MODE DÉMO</span>}
      <span className={"pill " + gpsPill[0]} title={gps.message}>{gpsPill[1]}</span>
      <span className={"pill " + (online ? (net.serverReachable ? "green" : "orange") : "orange")}>
        {online ? (net.serverReachable ? "● Internet connecté · serveur joignable" : "● Internet connecté · serveur injoignable") : "● Hors ligne"}
      </span>
      <span className={"pill " + (net.pending ? "gold" : "green")}>{net.syncing ? "⟳ Synchronisation…" : net.pending ? `⟳ ${net.pending} en attente de synchronisation` : "✓ Tout est synchronisé"}</span>
      <span className="pill cyan">Source : {gps.mode === "demo" ? "simulation (DÉMO)" : gps.mode === "gateway" ? "sac à dos ESP32" : "GPS du navigateur"}</span>
    </div>
  );
}

export function DemoToggle() {
  const demo = useDemo();
  return (
    <div className="feature-actions" style={{ marginTop: 10 }}>
      <button className={demo.on ? "" : "secondary"} onClick={async () => { await setDemo(!demo.on); toast(demo.on ? "Mode démo désactivé : GPS réel du navigateur." : "Mode démo activé : positions et ressources fictives."); }}>
        {demo.on ? "◉ Quitter le mode démo" : "○ Activer le mode démo"}
      </button>
    </div>
  );
}

export function DemoBanner() {
  const demo = useDemo(), net = useConnectivity();
  if (!demo.on) return null;
  return (
    <div className="demo-banner" role="note">
      <b>DÉMO</b><span>Données de démonstration — positions et ressources fictives, jamais envoyées au serveur.</span>
      <div className="feature-actions">
        {!net.forcedOffline
          ? <button className="secondary" onClick={() => { setForcedOffline(true); toast("Perte de connexion simulée : les données restent enregistrées localement."); }}>Simuler perte de connexion</button>
          : <button onClick={async () => { setForcedOffline(false); toast("Connexion rétablie (simulation) — synchronisation…"); await runSync(true); }}>Rétablir la connexion</button>}
      </div>
    </div>
  );
}

export const coord = formatCoord;

/** Real connectivity (not the legacy simulation): online / offline / items waiting to sync. */
export function OnlineBadge() {
  const c = useConnectivity();
  const online = c.browserOnline && !c.forcedOffline;
  const color = online ? "var(--green)" : "var(--orange)";
  const text = online ? "Système en ligne" : "Hors ligne";
  return <span className="online" style={{ color }} data-testid="online-badge"><i className="dot"></i> {text}{c.pending ? ` · ${c.pending} en attente` : ""}</span>;
}

export function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return <div className="dg-modal-bg" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="detail-card dg-modal" role="dialog">{children}</div></div>;
}
