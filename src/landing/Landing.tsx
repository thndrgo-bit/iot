import { useState } from "react";
import { NAV, HEADINGS, go, type PageId } from "../app/nav";
import { OnlineBadge } from "../shared/ui";
import { setDemo } from "../shared/demo";
import { ConnectedGear } from "./ConnectedGear";

/** Pages that are design concepts with simulated data (no real hardware behind them yet). */
const CONCEPTS = new Set<PageId>(["twin", "ar", "hydration", "clothing", "rescue", "weather", "companion"]);

const HOW = [
  ["⛁", "Hors ligne d'abord", "L'application, vos trajets et la carte des ressources restent sur l'appareil. Tout se synchronise au retour du réseau, sans rien perdre."],
  ["⌁", "Sac à dos ESP32", "Le sac peut fournir la position GPS à la place du téléphone, et les trajets s'exportent vers sa carte microSD (GPX, JSON)."],
  ["✓", "Confiance communautaire", "Chaque ressource est confirmée ou signalée par d'autres explorateurs. Une eau n'est jamais déclarée potable : traitez-la toujours."],
  ["◎", "Mode démo", "Une marche simulée et des ressources fictives pour tout essayer sans sortir. Chaque élément de démo est marqué DÉMO."]
] as const;

export default function Landing() {
  const [busy, setBusy] = useState(false);
  const enter = () => go("overview");
  const demo = async () => { setBusy(true); try { await setDemo(true); go("explore"); } finally { setBusy(false); } };

  return (
    <div className="landing" data-testid="landing">
      <header className="landing-top">
        <div className="brand landing-brand"><div className="logo">◆</div><div><h1>DESERT GUARD <span>2040</span></h1><small>Votre compagnon intelligent dans le désert</small></div></div>
        <div className="landing-top-right"><OnlineBadge /><button className="action" onClick={enter}>Entrer →</button></div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-inner">
          <span className="landing-eyebrow">Système d'assistance pour explorateurs</span>
          <h2>Votre compagnon intelligent <em>dans le désert</em></h2>
          <p>Santé de l'explorateur, équipement, itinéraire et ressources vitales réunis dans un seul centre de contrôle. Enregistrez votre trajet, retrouvez votre point de départ avec TrailBack et partagez les points d'eau et les abris avec la communauté.</p>
          <div className="landing-cta">
            <button className="landing-btn primary" onClick={enter}>Entrer dans le centre de contrôle</button>
            <button className="landing-btn ghost" onClick={demo} disabled={busy}>{busy ? "Préparation…" : "Essayer la démo"}</button>
          </div>
          <div className="landing-trust">
            <span>● Fonctionne hors ligne</span><span>● GPS sans Internet</span><span>● Synchronisé au retour du réseau</span>
          </div>
        </div>
      </section>

      <ConnectedGear />

      <section className="landing-section">
        <div className="landing-section-head">
          <span className="landing-eyebrow">Modules</span>
          <h3>Un écosystème connecté</h3>
          <p>Chaque module ouvre directement sa page dans le centre de contrôle.</p>
        </div>
        <div className="landing-grid">
          {NAV.map(([id, ico, label]) => id === "gps" ? (
            <button key={id} className="landing-card featured" data-testid={"card-" + id} onClick={() => go(id)}>
              <span className="landing-card-ico">{ico}</span>
              <span className="landing-card-body">
                <b>{label} <span className="pill gold">GPS réel</span></b>
                <small>{HEADINGS[id][1]}</small>
                <span className="landing-sub">
                  <span><i>⚑</i><b>Explore</b> — enregistrement d'expédition hors ligne et retour TrailBack</span>
                  <span><i>✦</i><b>LifeMap</b> — carte collaborative de l'eau, des abris, des secours et des dangers</span>
                </span>
              </span>
            </button>
          ) : (
            <button key={id} className="landing-card" data-testid={"card-" + id} onClick={() => go(id)}>
              <span className="landing-card-ico">{ico}</span>
              <span className="landing-card-body">
                <b>{label}{CONCEPTS.has(id) && <span className="pill">Concept</span>}</b>
                <small>{HEADINGS[id][1]}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="landing-section landing-how">
        <div className="landing-banner"><span className="landing-eyebrow">Conçu pour le terrain</span><h3>Pensé pour les zones sans réseau</h3></div>
        <div className="landing-how-grid">
          {HOW.map(([ico, title, text]) => (
            <article key={title} className="landing-how-card"><span>{ico}</span><b>{title}</b><p>{text}</p></article>
          ))}
        </div>
      </section>

      <section className="landing-final">
        <h3>Prêt pour l'expédition ?</h3>
        <button className="landing-btn primary" onClick={enter}>Entrer dans le centre de contrôle</button>
      </section>

      <footer className="landing-footer">DESERT GUARD 2040 — prototype · données des capteurs simulées, sauf Explore et LifeMap (GPS réel)</footer>
    </div>
  );
}
