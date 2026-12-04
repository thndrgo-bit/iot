import type { GpsSource, GpsFix, GpsErrorKind } from "./types";

/**
 * GPS from the physical ESP32 backpack, relayed by a local gateway (see docs/ESP32_GATEWAY.md).
 * Expected message (WebSocket text frame or HTTP JSON body):
 *   { "lat": 33.45, "lon": 9.02, "alt": 61, "acc": 4.5, "ts": 1733300000000, "fix": true, "heading": 210, "speed": 1.2 }
 * WebSocket is tried first; if it fails, the same URL is polled over HTTP every 2 s.
 */
export class GatewayGpsSource implements GpsSource {
  readonly kind = "gateway" as const;
  private ws: WebSocket | null = null;
  private poll: ReturnType<typeof setInterval> | null = null;
  private stopped = false;
  constructor(private url: string) {}

  static parse(msg: unknown): GpsFix | null {
    const m = msg as Record<string, unknown>;
    const n = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
    const lat = n(m?.lat), lon = n(m?.lon);
    if (m?.fix === false || lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return { lat, lon, alt: n(m.alt), accuracy: n(m.acc), heading: n(m.heading), speed: n(m.speed), timestamp: n(m.ts) ?? Date.now(), source: "gateway" };
  }

  start(onFix: (f: GpsFix) => void, onError: (k: GpsErrorKind, m: string) => void) {
    this.stopped = false;
    const handle = (raw: unknown) => {
      const f = GatewayGpsSource.parse(raw);
      if (f) onFix(f); else onError("unavailable", "Sac à dos connecté, mais pas de fix GPS.");
    };
    const httpUrl = this.url.replace(/^ws/, "http");
    const startPolling = () => {
      if (this.stopped || this.poll) return;
      this.poll = setInterval(async () => {
        try { handle(await (await fetch(httpUrl, { cache: "no-store" })).json()); }
        catch { onError("gateway", "Passerelle du sac à dos injoignable (" + httpUrl + ")."); }
      }, 2000);
    };
    try {
      this.ws = new WebSocket(this.url);
      this.ws.onmessage = e => { try { handle(JSON.parse(String(e.data))); } catch { /* ignore malformed frame */ } };
      this.ws.onerror = () => { this.ws?.close(); startPolling(); };
    } catch { startPolling(); }
  }

  stop() {
    this.stopped = true;
    this.ws?.close(); this.ws = null;
    if (this.poll) clearInterval(this.poll); this.poll = null;
  }
}
