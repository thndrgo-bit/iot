import type { GpsSource, GpsFix, GpsErrorKind } from "./types";

/** Browser Geolocation API. Works without Internet: the phone's GPS chip does not need a network. */
export class BrowserGpsSource implements GpsSource {
  readonly kind = "browser" as const;
  private watchId: number | null = null;

  start(onFix: (f: GpsFix) => void, onError: (k: GpsErrorKind, m: string) => void) {
    if (!("geolocation" in navigator)) { onError("unsupported", "Ce navigateur ne fournit pas la géolocalisation."); return; }
    this.watchId = navigator.geolocation.watchPosition(
      p => onFix({
        lat: p.coords.latitude, lon: p.coords.longitude,
        alt: p.coords.altitude ?? null, accuracy: p.coords.accuracy ?? null,
        heading: Number.isFinite(p.coords.heading as number) ? p.coords.heading : null,
        speed: Number.isFinite(p.coords.speed as number) ? p.coords.speed : null,
        timestamp: p.timestamp || Date.now(), source: "browser"
      }),
      e => onError(e.code === 1 ? "denied" : e.code === 3 ? "timeout" : "unavailable",
        e.code === 1 ? "Autorisation de localisation refusée." : e.code === 3 ? "Délai GPS dépassé — recherche du signal…" : "Position indisponible — signal GPS perdu."),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
    );
  }

  stop() { if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId); this.watchId = null; }
}
