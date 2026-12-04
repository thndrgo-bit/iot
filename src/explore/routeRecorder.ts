import { haversine } from "../shared/geo";
import type { GpsFix } from "../shared/gps/types";

export interface RecorderConfig { minDistanceM: number; maxIntervalMs: number; rejectAccuracyM: number; flagAccuracyM: number }
export interface LastKept { lat: number; lon: number; timestamp: number }

/**
 * Decide whether a fix becomes a route point. Pure, so it is unit-tested.
 * - Drops fixes too inaccurate to be useful.
 * - Avoids duplicates: needs real movement (beyond GPS jitter), or a periodic keep-alive point.
 */
export function shouldRecord(last: LastKept | null, fix: GpsFix, cfg: RecorderConfig): { keep: boolean; lowAccuracy: boolean; reason: string } {
  const acc = fix.accuracy ?? Infinity;
  if (acc > cfg.rejectAccuracyM) return { keep: false, lowAccuracy: true, reason: "précision insuffisante" };
  const lowAccuracy = acc > cfg.flagAccuracyM;
  if (!last) return { keep: true, lowAccuracy, reason: "premier point" };
  if (fix.timestamp <= last.timestamp) return { keep: false, lowAccuracy, reason: "horodatage déjà enregistré" };
  const moved = haversine(last, fix);
  const threshold = Math.max(cfg.minDistanceM, Number.isFinite(acc) ? acc / 2 : cfg.minDistanceM);
  if (moved >= threshold) return { keep: true, lowAccuracy, reason: "déplacement" };
  if (fix.timestamp - last.timestamp >= cfg.maxIntervalMs && moved > 0) return { keep: true, lowAccuracy, reason: "point périodique" };
  return { keep: false, lowAccuracy, reason: "doublon / immobile" };
}
