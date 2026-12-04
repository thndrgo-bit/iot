export interface GpsFix {
  lat: number; lon: number;
  alt: number | null; accuracy: number | null;
  heading: number | null; speed: number | null; // from the receiver; null when unknown
  timestamp: number;
  source: "browser" | "demo" | "gateway";
}

export type GpsErrorKind = "denied" | "unavailable" | "timeout" | "unsupported" | "gateway";

export interface GpsSource {
  readonly kind: GpsFix["source"];
  start(onFix: (f: GpsFix) => void, onError: (kind: GpsErrorKind, message: string) => void): void;
  stop(): void;
}
