export type SyncStatus = "local" | "pending" | "synced" | "conflict" | "rejected";

export type ExpeditionStatus = "recording" | "paused" | "completed";
export type GpsSourceKind = "browser" | "demo" | "gateway" | "import";

export interface Expedition {
  id: string; userId: string; name: string;
  startedAt: number; endedAt: number | null; updatedAt: number;
  status: ExpeditionStatus; totalDistance: number; pointCount: number;
  startLat: number | null; startLon: number | null;
  source: GpsSourceKind; syncStatus: SyncStatus; isDemo: boolean;
}

export interface RoutePoint {
  id: string; expeditionId: string; seq: number;
  lat: number; lon: number; alt: number | null; accuracy: number | null;
  timestamp: number; lowAccuracy: boolean;
  syncStatus: SyncStatus; isDemo: boolean;
}

export type Category = "water" | "shelter" | "medical" | "supplies" | "danger";
export type TrustStatus = "UNVERIFIED" | "COMMUNITY_CONFIRMED" | "VERIFIED" | "EXPIRED" | "DISPUTED" | "REPORTED_DANGEROUS";
export type Availability = "available" | "limited" | "unavailable" | "unknown";
export type Potability = "unverified" | "contamination_reported" | "not_applicable";
export type Condition = "good" | "fair" | "poor" | "unknown";

export interface Resource {
  id: string; contributorId: string; contributorName: string;
  name: string; category: Category; subtype: string;
  description: string; observations: string;
  lat: number; lon: number; gpsAccuracy: number | null;
  condition: Condition; availability: Availability;
  observedAt: number; createdAt: number; updatedAt: number;
  /** Derived by trust.ts — never set by hand. */
  trustStatus: TrustStatus; potability: Potability; confirmations: number; lastVerifiedAt: number | null;
  photo: string | null; // JPEG data URL, compressed client-side
  version: number;
  syncStatus: SyncStatus; isDemo: boolean;
  syncError?: string; conflict?: Resource | null;
}

export type VerificationType = "confirm" | "condition_update" | "observation";
export interface Verification {
  id: string; resourceId: string; verifierId: string; verifierName: string;
  type: VerificationType;
  lat: number | null; lon: number | null; gpsAccuracy: number | null; // proximity evidence only
  observation: string; condition: Condition | null; availability: Availability | null;
  createdAt: number; syncStatus: SyncStatus; isDemo: boolean; syncError?: string;
}

export type ReportType = "nonexistent" | "water_unavailable" | "water_contaminated" | "shelter_inaccessible" | "hazard";
export interface Report {
  id: string; resourceId: string; reporterId: string; reporterName: string;
  type: ReportType; description: string;
  lat: number | null; lon: number | null; gpsAccuracy: number | null;
  createdAt: number; syncStatus: SyncStatus; isDemo: boolean; syncError?: string;
}

export type Entity = "expedition" | "routePoint" | "resource" | "verification" | "report";
export interface SyncOp {
  id: string; // opId — idempotency key on the server
  entity: Entity; recordId: string;
  record: unknown; baseVersion: number | null;
  createdAt: number; attempts: number; nextAttemptAt: number;
  status: "pending" | "conflict"; lastError: string | null;
}

export interface SyncResult {
  opId: string; status: "applied" | "duplicate" | "conflict" | "rejected";
  record?: unknown; serverRecord?: unknown; error?: string;
}
