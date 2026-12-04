import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../shared/db";
import { config } from "../shared/config";
import { useGps, setGpsMode, startGps } from "../shared/gps/gps";
import { useDemo } from "../shared/demo";
import { formatDistance, formatDuration, formatCoord } from "../shared/geo";
import { FeatureHero, Metric } from "../legacy/common";
import { StatusPills, DemoBanner, DemoToggle, useNow } from "../shared/ui";
import { toast } from "../shared/toast";
import { useRecorder, getPoints } from "./expeditionService";
import { useExplore, exploreStore, exitTrailBack, persistTrail } from "./exploreStore";
import { guide, guideToTarget, type Guidance } from "./trailBack";
import { ExpeditionMap } from "./ExpeditionMap";
import { ExpeditionControls } from "./ExpeditionControls";
import { TrailBackPanel, DirectionDial, BearingText } from "./TrailBackPanel";
import { ExpeditionHistory, STATUS_LABEL } from "./ExpeditionHistory";
import type { RoutePoint } from "../shared/types";

export default function ExplorePage() {
  const gps = useGps(), demo = useDemo(), rec = useRecorder(), ex = useExplore();
  useEffect(() => { startGps(); }, []);
  const now = useNow();
  const active = useLiveQuery(() => rec.activeId ? db.expeditions.get(rec.activeId) : undefined, [rec.activeId]) ?? null;
  const latest = useLiveQuery(() => db.expeditions.orderBy("startedAt").reverse().filter(e => demo.on || !e.isDemo).first(), [demo.on]) ?? null;
  const shownId = ex.view === "inspect" ? ex.inspectId : ex.view === "trailback" ? ex.trailExpId : active?.id ?? null;
  const shown = useLiveQuery(() => shownId ? db.expeditions.get(shownId) : undefined, [shownId]) ?? null;
  const points = useLiveQuery(() => shownId ? getPoints(shownId) : Promise.resolve([] as RoutePoint[]), [shownId, shown?.pointCount]) ?? [];

  // TrailBack guidance follows every new fix.
  const [guidance, setGuidance] = useState<Guidance | null>(null);
  useEffect(() => {
    if (ex.view !== "trailback" || !ex.trail) { setGuidance(null); return; }
    const f = gps.lastFix;
    const g = guide(ex.trail, f ? { lat: f.lat, lon: f.lon } : null, f?.accuracy ?? null, config.trailBack.arrivalRadiusM);
    setGuidance(g);
    if (g.state.nextIdx !== ex.trail.nextIdx) {
      exploreStore.state.trail = g.state; persistTrail(); exploreStore.emit();
      if (g.arrived) toast("TrailBack : point de départ atteint.");
    }
  }, [gps.lastFix, ex.view, ex.trail]);

  const f = gps.lastFix;
  const targetGuide = ex.target ? guideToTarget(f ? { lat: f.lat, lon: f.lon } : null, ex.target) : null;
  const duration = shown ? (shown.endedAt ?? now) - shown.startedAt : 0;
  const label = ex.view === "trailback" ? "MODE TRAILBACK" : ex.view === "inspect" ? "CONSULTATION · " + (shown?.name ?? "") : active ? "EXPÉDITION EN COURS" : "SECTEUR D'EXPLORATION";
  const lastPoints = useMemo(() => points.slice(-60).reverse(), [points]);

  return (
    <section className="page active" id="explore">
      <FeatureHero icon="⚑" title="Explore — Expédition & TrailBack" sub="Enregistrez votre trajet hors ligne et retrouvez votre point de départ. Le GPS fonctionne sans Internet." rightLabel="EXPÉDITION" rightValue={active ? STATUS_LABEL[active.status][0].toUpperCase() : "PRÊTE"} extra={<DemoToggle />} />
      <DemoBanner />
      <StatusPills />

      <div className="metrics">
        <Metric accent="#C6AB80" head="Distance parcourue" icon="⚑" value={formatDistance(shown?.totalDistance ?? 0)} status={shown ? shown.name : "Aucune expédition"} />
        <Metric accent="#f6b94b" head="Durée" icon="◷" value={shown ? formatDuration(duration) : "—"} status={shown ? STATUS_LABEL[shown.status][0] : "En attente"} />
        <Metric accent="#35b9f5" head="Points enregistrés" icon="▤" value={shown?.pointCount ?? 0} status={rec.lastReason ? "Dernier : " + rec.lastReason : "Mémoire locale"} />
        <Metric accent="#42d58a" head="Précision GPS" icon="⌖" value={f?.accuracy != null ? "±" + Math.round(f.accuracy) : "—"} unit={f?.accuracy != null ? "m" : undefined} status={gps.status === "fix" ? "Signal disponible" : gps.status === "lost" ? "Dernière position connue" : "Pas de signal"} />
        <Metric accent="#9b79ff" head="Altitude" icon="▲" value={f?.alt != null ? Math.round(f.alt) : "—"} unit={f?.alt != null ? "m" : undefined} status={f?.alt != null ? "Mesurée" : "Non fournie"} />
        <Metric accent="#ff9b42" head="Point de départ" icon="⚐" value={<span style={{ fontSize: 13 }}>{shown?.startLat != null ? formatCoord({ lat: shown.startLat, lon: shown.startLon! }) : "—"}</span>} status={shown?.startLat != null ? "Enregistré" : "Non défini"} />
      </div>

      <div className="explore-layout">
        <article className="feature-card">
          <div className="panel-title"><h4>⌖ Carte de l'expédition</h4>
            {ex.view === "inspect" && <button className="action" onClick={() => { exploreStore.state.view = "live"; exploreStore.state.inspectId = null; exploreStore.emit(); }}>← Revenir au suivi en direct</button>}
          </div>
          <ExpeditionMap points={points} guidance={guidance} target={ex.target} follow={ex.follow} onFollow={v => { exploreStore.state.follow = v; exploreStore.emit(); }} label={label} />
          <div className="map-footer"><span>Position <b data-testid="position">{f ? formatCoord(f) : "inconnue"}</b></span>{f && gps.status !== "fix" && <span style={{ color: "var(--orange)" }}>Dernière position connue</span>}</div>
          <div style={{ marginTop: 12 }}><ExpeditionControls active={active} returnable={active && active.pointCount >= 2 ? active : latest} /></div>
        </article>

        <div className="side-stack">
          {ex.view === "trailback" && guidance && <TrailBackPanel g={guidance} name={shown?.name ?? ""} onExit={() => { exitTrailBack(); toast("TrailBack désactivé."); }} />}

          {ex.target && targetGuide && (
            <article className="feature-card" data-testid="target-nav">
              <div className="panel-title"><h4>➜ Navigation vers une ressource</h4><span className="pill gold">{ex.target.name}</span></div>
              <div className="guide"><DirectionDial bearingTo={targetGuide.bearing} /><div><span className="mini-label">Distance en ligne droite</span><div className="guide-big">{formatDistance(targetGuide.distance)}</div></div></div>
              <BearingText bearingTo={targetGuide.bearing} />
              <div className="warn-box">⚠ Distance à vol d'oiseau : elle ne tient compte ni du relief ni des obstacles.</div>
              <div className="feature-actions"><button className="secondary" onClick={() => { exploreStore.state.target = null; exploreStore.emit(); }}>Arrêter la navigation</button></div>
            </article>
          )}

          <article className="feature-card">
            <h4>◉ Position & source GPS</h4>
            <div className="data-row"><span>Latitude / longitude</span><b>{f ? formatCoord(f) : "—"}</b></div>
            <div className="data-row"><span>Dernier fix</span><b>{f ? new Date(f.timestamp).toLocaleTimeString("fr-FR") : "—"}</b></div>
            <div className="data-row"><span>État</span><b style={{ color: gps.status === "fix" ? "var(--green)" : "var(--orange)" }}>{gps.message || (gps.status === "fix" ? "Signal disponible" : "—")}</b></div>
            {!demo.on && (
              <div className="filter-tabs">
                <button className={gps.mode === "browser" ? "selected" : ""} onClick={() => setGpsMode("browser")}>GPS du navigateur</button>
                <button className={gps.mode === "gateway" ? "selected" : ""} onClick={() => setGpsMode("gateway")}>Sac à dos ESP32</button>
              </div>
            )}
            {gps.mode === "gateway" && !demo.on && (
              <form className="dg-form" onSubmit={e => { e.preventDefault(); const v = (new FormData(e.currentTarget).get("gw") as string).trim(); setGpsMode("gateway", v); toast("Passerelle : " + v); }}>
                <label>Adresse de la passerelle locale<input name="gw" defaultValue={gps.gatewayUrl} /></label>
                <div className="feature-actions" style={{ marginTop: 0 }}><button type="submit">Connecter</button></div>
              </form>
            )}
            <div className="info-box">Le GPS ne nécessite pas Internet : l'enregistrement continue hors ligne. Seule la synchronisation attend le retour du réseau.</div>
          </article>
        </div>
      </div>

      {points.length > 0 && (
        <details className="detail-card" style={{ marginBottom: 15 }}>
          <summary style={{ cursor: "pointer", color: "#f4c66f", fontSize: 13 }}>▤ Coordonnées du tracé (affichage sans fond de carte) — {points.length} points</summary>
          <div className="table-wrap coord-table" style={{ marginTop: 10, maxHeight: 260 }}><table className="data-table">
            <thead><tr><th>#</th><th>Latitude</th><th>Longitude</th><th>Altitude</th><th>Précision</th><th>Heure</th></tr></thead>
            <tbody>{lastPoints.map(p => <tr key={p.id}><td>{p.seq + 1}</td><td>{p.lat.toFixed(6)}</td><td>{p.lon.toFixed(6)}</td><td>{p.alt != null ? Math.round(p.alt) + " m" : "—"}</td><td style={{ color: p.lowAccuracy ? "var(--orange)" : undefined }}>{p.accuracy != null ? "±" + Math.round(p.accuracy) + " m" : "—"}</td><td>{new Date(p.timestamp).toLocaleTimeString("fr-FR")}</td></tr>)}</tbody>
          </table></div>
        </details>
      )}

      <ExpeditionHistory onInspect={id => { exploreStore.state.view = "inspect"; exploreStore.state.inspectId = id; exploreStore.state.follow = false; exploreStore.emit(); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </section>
  );
}
