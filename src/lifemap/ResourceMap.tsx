import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { BaseMap, prefetchTiles } from "../shared/map/BaseMap";
import { useGps } from "../shared/gps/gps";
import { isOnline } from "../shared/connectivity";
import { toast } from "../shared/toast";
import { CATEGORIES, TRUST } from "./categories";
import type { Resource } from "../shared/types";

const marker = (r: Resource, selected: boolean) => L.divIcon({
  className: "",
  html: `<div class="dg-res${selected ? " sel" : ""}${r.syncStatus === "pending" ? " pending" : ""}${r.isDemo ? " demo" : ""}" style="--ring:${TRUST[r.trustStatus].color}">${CATEGORIES[r.category].icon}</div>`,
  iconSize: [34, 34], iconAnchor: [17, 17]
});

export function ResourceMap({ resources, selectedId, onSelect, picking, onPick, draft }: {
  resources: Resource[]; selectedId: string | null; onSelect: (id: string) => void;
  picking: boolean; onPick: (lat: number, lon: number) => void; draft: { lat: number; lon: number } | null;
}) {
  const gps = useGps();
  const mapRef = useRef<L.Map | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const pos = useRef<L.Marker | null>(null);
  const draftM = useRef<L.Marker | null>(null);
  const pickRef = useRef({ picking, onPick });
  pickRef.current = { picking, onPick };
  const [ready, setReady] = useState(false);
  const [prep, setPrep] = useState<string | null>(null);
  const fitted = useRef(false);

  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    const seen = new Set<string>();
    for (const r of resources) {
      seen.add(r.id);
      let m = markers.current.get(r.id);
      if (!m) {
        m = L.marker([r.lat, r.lon], { title: r.name, riseOnHover: true }).addTo(map);
        m.on("click", () => onSelect(r.id));
        markers.current.set(r.id, m);
      }
      m.setLatLng([r.lat, r.lon]); m.setIcon(marker(r, r.id === selectedId)); m.setZIndexOffset(r.id === selectedId ? 900 : 0);
      m.off("click"); m.on("click", () => onSelect(r.id));
    }
    for (const [id, m] of markers.current) if (!seen.has(id)) { m.remove(); markers.current.delete(id); }
    if (!fitted.current && resources.length) { map.fitBounds(L.latLngBounds(resources.map(r => [r.lat, r.lon])).pad(.2)); fitted.current = true; }
  }, [resources, selectedId, ready, onSelect]);

  useEffect(() => {
    const sel = resources.find(r => r.id === selectedId);
    if (sel && mapRef.current) mapRef.current.panTo([sel.lat, sel.lon]);
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current, f = gps.lastFix; if (!map || !f) return;
    if (!pos.current) pos.current = L.marker([f.lat, f.lon], { icon: L.divIcon({ className: "", html: '<div class="dg-pos"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000, title: "Ma position" }).addTo(map);
    pos.current.setLatLng([f.lat, f.lon]);
  }, [gps.lastFix, ready]);

  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    if (!draft) { draftM.current?.remove(); draftM.current = null; return; }
    if (!draftM.current) draftM.current = L.marker([draft.lat, draft.lon], { icon: L.divIcon({ className: "", html: '<div class="dg-next"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(map);
    draftM.current.setLatLng([draft.lat, draft.lon]);
  }, [draft, ready]);

  useEffect(() => { mapRef.current?.getContainer().style.setProperty("cursor", picking ? "crosshair" : ""); }, [picking]);

  return (
    <>
      <div style={{ position: "relative" }}>
        <BaseMap height={420} onReady={m => { mapRef.current = m; m.on("click", e => { if (pickRef.current.picking) pickRef.current.onPick(e.latlng.lat, e.latlng.lng); }); setReady(true); }} />
        <span className="map-label" style={{ zIndex: 500 }}>{picking ? "CLIQUEZ SUR LA CARTE POUR PLACER LA RESSOURCE" : "N ↑ · RESSOURCES VITALES"}</span>
        <div className="map-legend">{Object.values(CATEGORIES).map(c => <span key={c.label}>{c.icon} {c.label}</span>)}<span><i className="legend-blue"></i>Ma position</span></div>
      </div>
      <div className="feature-actions">
        <button className="secondary" disabled={!gps.lastFix} onClick={() => gps.lastFix && mapRef.current?.setView([gps.lastFix.lat, gps.lastFix.lon], 15)}>◎ Ma position</button>
        <button className="secondary" disabled={!resources.length} onClick={() => mapRef.current?.fitBounds(L.latLngBounds(resources.map(r => [r.lat, r.lon])).pad(.2))}>⤢ Toutes les ressources</button>
        <button className="secondary" disabled={!!prep} onClick={async () => {
          const map = mapRef.current; if (!map) return;
          if (!isOnline()) { toast("Connexion nécessaire pour télécharger le fond de carte."); return; }
          setPrep("0/…"); const r = await prefetchTiles(map, (d, t) => setPrep(`${d}/${t}`)); setPrep(null);
          toast(`${r.ok} / ${r.total} tuiles enregistrées pour une utilisation hors ligne.`);
        }}>{prep ? "Téléchargement " + prep : "⬇ Préparer la zone hors ligne"}</button>
      </div>
    </>
  );
}
