import type { Expedition, RoutePoint } from "../shared/types";

const xmlEsc = (s: string) => s.replace(/[<>&"']/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]!));

export function toGpx(exp: Expedition, pts: RoutePoint[]): string {
  const seg = pts.map(p => `      <trkpt lat="${p.lat}" lon="${p.lon}">${p.alt !== null ? `<ele>${p.alt.toFixed(1)}</ele>` : ""}<time>${new Date(p.timestamp).toISOString()}</time>${p.accuracy !== null ? `<hdop>${(p.accuracy / 5).toFixed(1)}</hdop>` : ""}</trkpt>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="DESERT GUARD 2040" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${xmlEsc(exp.name)}</name><time>${new Date(exp.startedAt).toISOString()}</time>${exp.isDemo ? "<desc>DONNÉES DE DÉMONSTRATION — positions fictives</desc>" : ""}</metadata>
  <trk><name>${xmlEsc(exp.name)}</name>
    <trkseg>
${seg}
    </trkseg>
  </trk>
</gpx>`;
}

export function toJson(exp: Expedition, pts: RoutePoint[]): string {
  return JSON.stringify({ format: "desert-guard-route/1", expedition: exp, points: pts.map(({ lat, lon, alt, accuracy, timestamp, seq }) => ({ seq, lat, lon, alt, accuracy, timestamp })) }, null, 1);
}

export interface ImportedPoint { lat: number; lon: number; alt: number | null; accuracy: number | null; timestamp: number }

/** Parse a route file from the backpack's microSD card: GPX, our JSON, or CSV (lat,lon[,alt,acc,timestamp]). */
export function parseRouteFile(name: string, text: string): { name: string; points: ImportedPoint[] } {
  const base = name.replace(/\.[^.]+$/, "");
  const valid = (p: ImportedPoint) => Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;
  const t = text.trim();
  if (t.startsWith("<")) {
    const doc = new DOMParser().parseFromString(t, "application/xml");
    const pts = [...doc.getElementsByTagName("trkpt"), ...doc.getElementsByTagName("rtept")].map((el, i) => ({
      lat: parseFloat(el.getAttribute("lat") || ""), lon: parseFloat(el.getAttribute("lon") || ""),
      alt: el.getElementsByTagName("ele")[0] ? parseFloat(el.getElementsByTagName("ele")[0].textContent || "") : null,
      accuracy: null, timestamp: Date.parse(el.getElementsByTagName("time")[0]?.textContent || "") || Date.now() + i
    }));
    return { name: doc.getElementsByTagName("name")[0]?.textContent || base, points: pts.filter(valid) };
  }
  if (t.startsWith("{") || t.startsWith("[")) {
    const j = JSON.parse(t);
    const arr: any[] = Array.isArray(j) ? j : j.points ?? [];
    return { name: j.expedition?.name || base, points: arr.map((p, i) => ({ lat: +p.lat, lon: +(p.lon ?? p.lng), alt: p.alt ?? null, accuracy: p.accuracy ?? p.acc ?? null, timestamp: +(p.timestamp ?? p.ts) || Date.now() + i })).filter(valid) };
  }
  const rows = t.split(/\r?\n/).filter(l => l && !/^[a-z]/i.test(l));
  return { name: base, points: rows.map((l, i) => { const c = l.split(/[,;\t]/).map(s => s.trim()); return { lat: +c[0], lon: +c[1], alt: c[2] ? +c[2] : null, accuracy: c[3] ? +c[3] : null, timestamp: c[4] ? (Number(c[4]) || Date.parse(c[4])) : Date.now() + i }; }).filter(valid) };
}

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
