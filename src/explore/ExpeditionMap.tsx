import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { BaseMap, prefetchTiles } from "../shared/map/BaseMap";
import { useGps } from "../shared/gps/gps";
import { toast } from "../shared/toast";
import { isOnline } from "../shared/connectivity";
import type { RoutePoint } from "../shared/types";
import type { Guidance } from "./trailBack";
import type { Target } from "./exploreStore";

const SAND = "#C6AB80", GOLD = "#f6b94b";
const icon = (cls: string, html = "") => L.divIcon({ className: "", html: `<div class="${cls}">${html}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });

export function ExpeditionMap({ points, guidance, target, follow, onFollow, label }: {
  points: RoutePoint[]; guidance: Guidance | null; target: Target | null; follow: boolean; onFollow: (v: boolean) => void; label: string;
}) {
  const gps = useGps();
  const mapRef = useRef<L.Map | null>(null);
  const layers = useRef<{ route?: L.Polyline; back?: L.Polyline; start?: L.Marker; pos?: L.Marker; acc?: L.Circle; next?: L.Marker; target?: L.Marker; targetLine?: L.Polyline }>({});
  const [ready, setReady] = useState(false);
  const [prep, setPrep] = useState<{ done: number; total: number } | null>(null);
  const fitted = useRef<string | null>(null);

  // Recorded route + start
  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    const l = layers.current;
    const ll = points.map(p => L.latLng(p.lat, p.lon));
    if (!l.route) l.route = L.polyline([], { color: SAND, weight: 5, opacity: .95, lineCap: "round" }).addTo(map);
    l.route.setLatLngs(ll);
    if (ll.length) {
      if (!l.start) l.start = L.marker(ll[0], { icon: icon("dg-start", "⚑"), title: "Point de départ" }).addTo(map);
      l.start.setLatLng(ll[0]);
    } else if (l.start) { l.start.remove(); l.start = undefined; }
    const key = points[0]?.expeditionId ?? null;
    if (key && fitted.current !== key && ll.length > 1) { map.fitBounds(L.latLngBounds(ll).pad(.25)); fitted.current = key; }
  }, [points, ready]);

  // Current position (last known position stays visible when GPS is lost)
  useEffect(() => {
    const map = mapRef.current, f = gps.lastFix; if (!map || !f) return;
    const l = layers.current, at = L.latLng(f.lat, f.lon), stale = gps.status !== "fix";
    if (!l.pos) l.pos = L.marker(at, { icon: icon("dg-pos"), zIndexOffset: 1000, title: "Position actuelle" }).addTo(map);
    l.pos.setLatLng(at); l.pos.setIcon(icon("dg-pos" + (stale ? " stale" : "")));
    if (!l.acc) l.acc = L.circle(at, { radius: 1, color: "#35b9f5", weight: 1, fillOpacity: .08 }).addTo(map);
    l.acc.setLatLng(at); l.acc.setRadius(f.accuracy ?? 0);
    if (follow) map.panTo(at, { animate: true });
  }, [gps.lastFix, gps.status, follow, ready]);

  // TrailBack: remaining reversed route + next waypoint
  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    const l = layers.current;
    if (!guidance) { l.back?.remove(); l.next?.remove(); l.back = l.next = undefined; return; }
    const f = gps.lastFix;
    const rest = guidance.state.route.slice(guidance.state.nextIdx).map(p => L.latLng(p.lat, p.lon));
    const line = f && !guidance.arrived ? [L.latLng(f.lat, f.lon), ...rest] : rest;
    if (!l.back) l.back = L.polyline([], { color: GOLD, weight: 3, dashArray: "6 9", opacity: .95 }).addTo(map);
    l.back.setLatLngs(line);
    if (guidance.next) {
      const at = L.latLng(guidance.next.lat, guidance.next.lon);
      if (!l.next) l.next = L.marker(at, { icon: icon("dg-next"), title: "Prochain point" }).addTo(map);
      l.next.setLatLng(at);
    } else { l.next?.remove(); l.next = undefined; }
  }, [guidance, gps.lastFix, ready]);

  // Navigation target from LifeMap
  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    const l = layers.current;
    if (!target) { l.target?.remove(); l.targetLine?.remove(); l.target = l.targetLine = undefined; return; }
    const at = L.latLng(target.lat, target.lon);
    if (!l.target) l.target = L.marker(at, { icon: icon("dg-next"), title: target.name }).addTo(map);
    l.target.setLatLng(at);
    const f = gps.lastFix;
    if (f) {
      if (!l.targetLine) l.targetLine = L.polyline([], { color: GOLD, weight: 3, dashArray: "6 9" }).addTo(map);
      l.targetLine.setLatLngs([L.latLng(f.lat, f.lon), at]);
    }
  }, [target, gps.lastFix, ready]);

  async function prepare() {
    const map = mapRef.current; if (!map) return;
    if (!isOnline()) { toast("Connexion nécessaire pour télécharger le fond de carte."); return; }
    setPrep({ done: 0, total: 1 });
    const r = await prefetchTiles(map, (done, total) => setPrep({ done, total }));
    setPrep(null);
    toast(`${r.ok} / ${r.total} tuiles enregistrées pour une utilisation hors ligne.`);
  }

  return (
    <>
      <div style={{ position: "relative" }}>
        <BaseMap height={380} onReady={m => { mapRef.current = m; m.on("dragstart", () => onFollow(false)); setReady(true); }} />
        <span className="map-label" style={{ zIndex: 500 }}>N ↑ &nbsp; {label}</span>
        <div className="map-legend"><span><i className="legend-line" style={{ background: SAND }}></i>Trajet enregistré</span>{guidance && <span><i className="legend-line" style={{ background: GOLD }}></i>Trajet retour</span>}<span><i className="legend-blue"></i>Position actuelle</span><span>⚑ Point de départ</span></div>
      </div>
      <div className="feature-actions">
        <button className="secondary" onClick={() => { onFollow(true); const f = gps.lastFix; if (f) mapRef.current?.setView([f.lat, f.lon], Math.max(15, mapRef.current.getZoom())); }} disabled={!gps.lastFix}>◎ Centrer sur ma position</button>
        <button className="secondary" onClick={() => { const ll = points.map(p => L.latLng(p.lat, p.lon)); if (ll.length) mapRef.current?.fitBounds(L.latLngBounds(ll).pad(.25)); }} disabled={!points.length}>⤢ Voir tout le trajet</button>
        <button className="secondary" onClick={prepare} disabled={!!prep}>{prep ? `Téléchargement ${prep.done}/${prep.total}…` : "⬇ Préparer la zone hors ligne"}</button>
      </div>
      {prep && <div className="progress-line"><span style={{ width: (prep.done / Math.max(1, prep.total) * 100) + "%" }}></span></div>}
    </>
  );
}
