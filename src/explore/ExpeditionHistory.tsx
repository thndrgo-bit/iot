import { useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../shared/db";
import { formatDistance, formatDuration } from "../shared/geo";
import { getPoints, importRoute } from "./expeditionService";
import { toGpx, toJson, download, parseRouteFile } from "./gpx";
import { activateTrailBack, exploreStore } from "./exploreStore";
import { toast } from "../shared/toast";
import { useDemo } from "../shared/demo";
import type { Expedition, SyncStatus } from "../shared/types";

export const STATUS_LABEL: Record<Expedition["status"], [string, string]> = { recording: ["Enregistrement", "green"], paused: ["En pause", "orange"], completed: ["Terminée", ""] };
export const SYNC_LABEL: Record<SyncStatus, [string, string]> = { local: ["Locale (démo)", "gold"], pending: ["En attente", "gold"], synced: ["Synchronisée", "green"], conflict: ["Conflit", "red"], rejected: ["Refusée", "red"] };

const slug = (s: string) => s.normalize("NFD").replace(/[^\w]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "expedition";

export function ExpeditionHistory({ onInspect }: { onInspect: (id: string) => void }) {
  const demo = useDemo();
  const rows = useLiveQuery(() => db.expeditions.orderBy("startedAt").reverse().toArray(), []) ?? [];
  const visible = rows.filter(e => demo.on || !e.isDemo);
  const file = useRef<HTMLInputElement>(null);

  async function exportAs(e: Expedition, kind: "gpx" | "json") {
    const pts = await getPoints(e.id);
    if (kind === "gpx") download(slug(e.name) + ".gpx", toGpx(e, pts), "application/gpx+xml");
    else download(slug(e.name) + ".json", toJson(e, pts), "application/json");
    toast(`Trajet exporté (${kind.toUpperCase()}) — copiez-le sur la carte microSD du sac pour une sauvegarde.`);
  }
  async function onImport(f: File) {
    try {
      const parsed = parseRouteFile(f.name, await f.text());
      const exp = await importRoute(parsed.name, parsed.points);
      toast(`${exp.pointCount} points importés.`);
    } catch (err) { toast("Import impossible : " + (err as Error).message); }
  }

  return (
    <article className="detail-card" data-testid="history">
      <div className="panel-title"><h4>◷ Historique des expéditions</h4>
        <div className="feature-actions" style={{ marginTop: 0 }}>
          <button className="secondary" onClick={() => file.current?.click()}>⬆ Importer (microSD : GPX, JSON, CSV)</button>
          <input ref={file} type="file" accept=".gpx,.json,.csv,.txt" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void onImport(f); e.target.value = ""; }} />
        </div>
      </div>
      {visible.length === 0 ? <p>Aucune expédition enregistrée pour le moment. Appuyez sur START pour commencer.</p> : (
        <div className="table-wrap"><table className="data-table" style={{ minWidth: 760 }}>
          <thead><tr><th>Expédition</th><th>Départ</th><th>Date</th><th>Durée</th><th>Distance</th><th>Points</th><th>Statut</th><th>Synchro</th><th>Actions</th></tr></thead>
          <tbody>
            {visible.map(e => (
              <tr key={e.id}>
                <td><b style={{ color: "var(--text)" }}>{e.name}</b>{e.isDemo && <> <span className="pill demo" style={{ padding: "2px 6px" }}>DÉMO</span></>}</td>
                <td>{e.startLat !== null ? `${e.startLat.toFixed(4)}, ${e.startLon!.toFixed(4)}` : "—"}</td>
                <td>{new Date(e.startedAt).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td>{formatDuration((e.endedAt ?? Date.now()) - e.startedAt)}</td>
                <td>{formatDistance(e.totalDistance)}</td>
                <td>{e.pointCount}</td>
                <td><span className={"pill " + STATUS_LABEL[e.status][1]}>{STATUS_LABEL[e.status][0]}</span></td>
                <td><span className={"pill " + SYNC_LABEL[e.syncStatus][1]}>{SYNC_LABEL[e.syncStatus][0]}</span></td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <div className="feature-actions" style={{ marginTop: 0, flexWrap: "nowrap" }}>
                    <button className="secondary" onClick={() => onInspect(e.id)}>Voir</button>
                    <button className="secondary" disabled={e.pointCount < 2} onClick={async () => { if (await activateTrailBack(e.id)) { exploreStore.state.inspectId = null; toast("TrailBack activé pour « " + e.name + " »."); } }}>↶ Retour</button>
                    <button className="secondary" disabled={!e.pointCount} onClick={() => exportAs(e, "gpx")}>GPX</button>
                    <button className="secondary" disabled={!e.pointCount} onClick={() => exportAs(e, "json")}>JSON</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <p className="chart-disclaimer">Le stockage du navigateur n'est pas une sauvegarde permanente : exportez les trajets importants (GPX/JSON) vers la carte microSD du sac à dos.</p>
    </article>
  );
}
