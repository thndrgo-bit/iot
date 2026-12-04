import { useState } from "react";
import { NAV, go, enterTarget } from "../app/nav";
import { OnlineBadge, useNow } from "../shared/ui";
import { useGps } from "../shared/gps/gps";
import { useConnectivity } from "../shared/connectivity";
import { setDemo } from "../shared/demo";
import { useSim, r } from "../legacy/sim";
import { HudScene, Callout, useDevices, type GearId } from "./HudScene";

const GPS_LABEL: Record<string, [string, string]> = {
  fix: ["VERROUILLÉ", "ok"], searching: ["RECHERCHE", "warn"], lost: ["PERDU", "warn"],
  denied: ["REFUSÉ", "bad"], unsupported: ["ABSENT", "bad"], error: ["ERREUR", "bad"], off: ["EN ATTENTE", "idle"]
};

/** The boot read-out plays once per browser session (and never with reduced motion). */
const BOOTED = "dg.booted";
function firstBoot() {
  try {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || sessionStorage.getItem(BOOTED)) return false;
    sessionStorage.setItem(BOOTED, "1");
    return true;
  } catch { return false; }
}

/** Heart-rate sparkline from the SmartBand history. */
function Spark({ values }: { values: number[] }) {
  const v = values.slice(-24), lo = Math.min(...v) - 2, hi = Math.max(...v) + 2;
  const pts = v.map((y, i) => `${(i / (v.length - 1)) * 100},${30 - ((y - lo) / (hi - lo)) * 28}`).join(" ");
  return <svg className="hud-spark" viewBox="0 0 100 32" preserveAspectRatio="none"><polyline points={pts} /></svg>;
}

export default function Landing() {
  const [boot] = useState(firstBoot);
  const [hot, setHot] = useState<GearId | null>(null);
  const [busy, setBusy] = useState(false);
  const S = useSim();
  const gps = useGps();
  const conn = useConnectivity();
  const now = useNow(1000);
  const devices = useDevices();
  const linked = devices.length;
  const [gpsText, gpsTone] = GPS_LABEL[gps.status] ?? GPS_LABEL.off;
  const enter = () => go(enterTarget());
  const demo = async () => { setBusy(true); try { await setDemo(true); go("explore"); } finally { setBusy(false); } };
  const alert = S.alerts[0];

  return (
    <div className={"hud" + (boot ? " booting" : "")} data-testid="landing">
      <div className="hud-grid" aria-hidden="true" />
      <div className="hud-scan" aria-hidden="true" />
      <span className="hud-corner tl" /><span className="hud-corner tr" /><span className="hud-corner bl" /><span className="hud-corner br" />

      {boot && (
        <div className="hud-boot" aria-hidden="true">
          <p>DESERT GUARD 2040 · SÉQUENCE DE DÉMARRAGE</p>
          {devices.map((d, i) => <p key={d.id} style={{ animationDelay: `${0.25 + i * 0.22}s` }}>&gt; Connexion {d.name} [{d.code}] … <b>OK</b></p>)}
          <p style={{ animationDelay: "1.45s" }}>&gt; <b>SYSTÈME PRÊT</b></p>
        </div>
      )}

      <header className="hud-top hud-reveal">
        <div className="hud-brand"><span className="logo">◆</span><div><h1>DESERT GUARD <span>2040</span></h1><small>Système d'assistance pour explorateurs</small></div></div>
        <div className="hud-status">
          <OnlineBadge />
          <span className={"hud-chip " + gpsTone}>GPS · {gpsText}</span>
          <span className={"hud-chip " + (conn.pending ? "warn" : "ok")}>SYNC · {conn.pending ? `${conn.pending} EN ATTENTE` : "À JOUR"}</span>
          <span className="hud-clock">{new Date(now).toLocaleTimeString("fr-FR")}</span>
          <button className="hud-btn small" onClick={enter}>ENTRER ▸</button>
        </div>
      </header>

      <main className="hud-main">
        <div className="hud-col left hud-reveal">
          <h2 className="hud-label">ÉQUIPEMENT PORTÉ</h2>
          {devices.filter(d => d.side === "left").map(d => <Callout key={d.id} d={d} hot={hot} setHot={setHot} />)}
        </div>

        <div className="hud-center">
          <HudScene hot={hot} setHot={setHot} />
        </div>

        <div className="hud-col right hud-reveal">
          <section className="hud-panel">
            <h2 className="hud-label">TÉLÉMÉTRIE</h2>
            <div className="hud-tele"><span>♥</span><b>{r(S.heart)}</b><em>bpm</em><Spark values={S.heartHistory} /></div>
          </section>
          {devices.filter(d => d.side === "right").map(d => <Callout key={d.id} d={d} hot={hot} setHot={setHot} />)}
          <section className="hud-panel">
            <h2 className="hud-label">ENVIRONNEMENT</h2>
            <div className="hud-env">
              <span><em>Temp.</em><b>{r(S.env.temp)} °C</b></span><span><em>Vent</em><b>{r(S.env.wind)} km/h</b></span>
              <span><em>UV</em><b>{S.env.uv}</b></span><span><em>Poussière</em><b>{S.env.dust}</b></span>
            </div>
            {alert && <p className={"hud-alert " + alert.type}>▲ {alert.title} · {alert.time}</p>}
          </section>
        </div>
      </main>

      <footer className="hud-bottom hud-reveal">
        <p className="hud-cmd"><span>&gt; INITIALISATION TERMINÉE · {linked}/{linked} ÉQUIPEMENTS LIÉS · GPS {gpsText}</span><i className="hud-caret" /></p>
        <div className="hud-actions">
          <button className="hud-btn primary" onClick={enter}>Accéder au centre de contrôle</button>
          <button className="hud-btn" onClick={demo} disabled={busy}>{busy ? "Préparation…" : "Mode démo"}</button>
        </div>
        <nav className="hud-modules" aria-label="Modules">
          {NAV.map(([id, ico, label]) => (
            <button key={id} className="hud-module" data-testid={"card-" + id} title={label} aria-label={label} onClick={() => go(id)}>
              <span>{ico}</span><small>{label}</small>
            </button>
          ))}
        </nav>
        <p className="hud-foot">Prototype · valeurs des capteurs simulées, sauf Explore et LifeMap (GPS réel) · fonctionne hors ligne</p>
      </footer>
    </div>
  );
}
