import { createStore, useStore } from "../store";
import { config } from "../config";
import type { GpsFix, GpsSource, GpsErrorKind } from "./types";
import { BrowserGpsSource } from "./BrowserGpsSource";
import { DemoGpsSource } from "./DemoGpsSource";
import { GatewayGpsSource } from "./GatewayGpsSource";

export type GpsMode = "browser" | "demo" | "gateway";
export type GpsStatus = "off" | "searching" | "fix" | "lost" | "denied" | "unsupported" | "error";

// One GPS manager for the whole app, so recording continues while the user browses other pages.
export const gpsStore = createStore({
  mode: (localStorage.getItem("dg.gpsMode") as GpsMode) || "browser",
  gatewayUrl: localStorage.getItem("dg.gatewayUrl") || config.gatewayUrl,
  status: "off" as GpsStatus,
  lastFix: null as GpsFix | null,
  message: "",
  /** Device compass heading (absolute), only when the sensor gives a real absolute value. */
  compass: null as number | null
});
export const useGps = () => useStore(gpsStore);

let source: GpsSource | null = null;
let lostTimer: ReturnType<typeof setInterval> | null = null;
const fixListeners = new Set<(f: GpsFix) => void>();
export const onFix = (fn: (f: GpsFix) => void) => { fixListeners.add(fn); return () => { fixListeners.delete(fn); }; };

export function getDemoSource(): DemoGpsSource | null { return source instanceof DemoGpsSource ? source : null; }

export function startGps() {
  if (source) return;
  const s = gpsStore.state;
  source = s.mode === "demo" ? new DemoGpsSource() : s.mode === "gateway" ? new GatewayGpsSource(s.gatewayUrl) : new BrowserGpsSource();
  s.status = "searching"; s.message = s.mode === "demo" ? "Position simulée (DÉMO)" : "Recherche du signal GPS…"; gpsStore.emit();
  source.start(
    fix => {
      s.lastFix = fix; s.status = "fix"; s.message = ""; gpsStore.emit();
      fixListeners.forEach(l => l(fix));
    },
    (kind: GpsErrorKind, message: string) => {
      s.status = kind === "denied" ? "denied" : kind === "unsupported" ? "unsupported" : s.lastFix ? "lost" : "error";
      s.message = message; gpsStore.emit();
    }
  );
  lostTimer = setInterval(() => {
    if (s.status === "fix" && s.lastFix && Date.now() - s.lastFix.timestamp > config.gps.lostAfterMs) {
      s.status = "lost"; s.message = "Signal GPS perdu — dernière position connue affichée."; gpsStore.emit();
    }
  }, 5000);
}

export function stopGps() {
  source?.stop(); source = null;
  if (lostTimer) clearInterval(lostTimer); lostTimer = null;
  gpsStore.state.status = "off"; gpsStore.emit();
}

export function setGpsMode(mode: GpsMode, gatewayUrl?: string) {
  const s = gpsStore.state;
  const wasOn = !!source;
  stopGps();
  s.mode = mode; s.lastFix = null;
  if (gatewayUrl) { s.gatewayUrl = gatewayUrl; localStorage.setItem("dg.gatewayUrl", gatewayUrl); }
  localStorage.setItem("dg.gpsMode", mode);
  if (wasOn) startGps(); else gpsStore.emit();
}

// ---- Compass: only trusted when the browser says the value is absolute (true/magnetic north) ----
let compassOn = false;
export async function enableCompass(): Promise<boolean> {
  if (compassOn) return true;
  const DOE: any = (window as any).DeviceOrientationEvent;
  if (!DOE) return false;
  if (typeof DOE.requestPermission === "function") {
    try { if ((await DOE.requestPermission()) !== "granted") return false; } catch { return false; }
  }
  const handler = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
    let h: number | null = null;
    if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;             // iOS: already absolute
    else if (e.absolute && typeof e.alpha === "number") h = (360 - e.alpha) % 360;          // Android absolute event
    gpsStore.state.compass = h; gpsStore.emit();
  };
  window.addEventListener("deviceorientationabsolute" as any, handler as any);
  window.addEventListener("deviceorientation", handler as any);
  compassOn = true;
  return true;
}

/**
 * Best reliable heading available, or null. The receiver's course is only meaningful
 * while moving (> 0.7 m/s); otherwise rely on an absolute compass, else admit we don't know.
 */
export function reliableHeading(): number | null {
  const s = gpsStore.state, f = s.lastFix;
  if (f && f.heading !== null && (f.speed ?? 0) > 0.7 && s.status === "fix") return f.heading;
  return s.compass;
}
