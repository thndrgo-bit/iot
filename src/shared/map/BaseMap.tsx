import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { config } from "../config";

/**
 * Leaflet map with an offline-aware tile layer. Tiles come from the network or the
 * service-worker cache; when neither has them, a sand grid stays visible underneath,
 * so routes and markers (drawn as vector layers from IndexedDB) remain usable.
 */
export function BaseMap({ onReady, className = "", height = 380, center = [33.41, 8.95], zoom = 13 }: {
  onReady: (map: L.Map) => void; className?: string; height?: number | string; center?: [number, number]; zoom?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [tilesDown, setTilesDown] = useState(false);

  useEffect(() => {
    if (!el.current) return;
    // Zoom buttons top-right: the top-left corner holds the site's map label.
    const map = L.map(el.current, { center, zoom, zoomControl: false, attributionControl: true });
    L.control.zoom({ position: "topright" }).addTo(map);
    let ok = 0, failed = 0;
    const layer = L.tileLayer(config.tileUrl, { maxZoom: 18, attribution: config.tileAttribution, crossOrigin: true });
    layer.on("tileload", () => { ok++; setTilesDown(false); });
    layer.on("tileerror", () => { failed++; if (failed > 3 && ok === 0) setTilesDown(true); });
    layer.on("loading", () => { ok = 0; failed = 0; });
    layer.addTo(map);
    onReady(map);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el.current);
    return () => { ro.disconnect(); map.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={"dg-map " + className} style={{ height }}>
      <div ref={el} className="dg-map-canvas" />
      {tilesDown && <span className="dg-map-offline">Fond de carte indisponible — le tracé et les coordonnées restent affichés</span>}
    </div>
  );
}

/** Slippy-map tile indices for a lat/lon at zoom z. */
export function tileXY(lat: number, lon: number, z: number) {
  const n = 2 ** z, x = Math.floor((lon + 180) / 360 * n);
  const r = lat * Math.PI / 180, y = Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n);
  return { x: Math.max(0, Math.min(n - 1, x)), y: Math.max(0, Math.min(n - 1, y)) };
}

export function tilesForBounds(b: L.LatLngBounds, zMin: number, zMax: number, max: number): string[] {
  const urls: string[] = [];
  for (let z = zMin; z <= zMax; z++) {
    const a = tileXY(b.getNorth(), b.getWest(), z), c = tileXY(b.getSouth(), b.getEast(), z);
    for (let x = a.x; x <= c.x; x++) for (let y = a.y; y <= c.y; y++) {
      if (urls.length >= max) return urls;
      urls.push(config.tileUrl.replace("{s}", "a").replace("{z}", String(z)).replace("{x}", String(x)).replace("{y}", String(y)));
    }
  }
  return urls;
}

/**
 * Download the visible area's tiles so the service worker caches them for offline use.
 * Capped (config.tilePrefetchMax). Respect your tile provider's policy: OSM's public servers forbid bulk downloads.
 */
export async function prefetchTiles(map: L.Map, onProgress: (done: number, total: number) => void): Promise<{ ok: number; total: number }> {
  const z = map.getZoom();
  const urls = tilesForBounds(map.getBounds(), z, Math.min(18, z + 3), config.tilePrefetchMax);
  let done = 0, ok = 0;
  const queue = [...urls];
  const worker = async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      try { const r = await fetch(u, { mode: "cors" }); if (r.ok) ok++; } catch { /* offline or blocked */ }
      onProgress(++done, urls.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { ok, total: urls.length };
}
