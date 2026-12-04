import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../shared/db";
import { config } from "../shared/config";
import { getIdentity } from "../shared/identity";
import { computeTrust } from "../shared/trust";
import { haversine, formatDistance, formatCoord } from "../shared/geo";
import { useGps } from "../shared/gps/gps";
import { resolveConflict } from "../shared/sync";
import { toast } from "../shared/toast";
import { CATEGORIES, TRUST, AVAILABILITY, CONDITION, POTABILITY, REPORT_TYPES, POTABILITY_NOTICE, subtypeLabel } from "./categories";
import { VerificationPanel } from "./VerificationPanel";
import { SYNC_LABEL } from "../explore/ExpeditionHistory";
import type { Resource } from "../shared/types";

const fmtDate = (t: number | null) => t ? new Date(t).toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Jamais";

export function TrustChip({ s }: { s: Resource["trustStatus"] }) {
  return <span className="trust-chip" style={{ color: TRUST[s].color, borderColor: TRUST[s].color + "77", background: TRUST[s].color + "14" }} title={TRUST[s].help} data-testid="trust-status"><i></i>{TRUST[s].label}</span>;
}

export function ResourceDetails({ res, onNavigate, onEdit, onClose }: { res: Resource; onNavigate: () => void; onEdit: () => void; onClose: () => void }) {
  const gps = useGps(), me = getIdentity();
  const verifs = useLiveQuery(() => db.verifications.where("resourceId").equals(res.id).toArray(), [res.id]) ?? [];
  const reports = useLiveQuery(() => db.reports.where("resourceId").equals(res.id).toArray(), [res.id]) ?? [];
  const cat = CATEGORIES[res.category];
  const f = gps.lastFix;
  const dist = f ? haversine(f, res) : null;
  const t = computeTrust(res, verifs, reports, Date.now(), config.trust);
  const history = [
    ...verifs.map(v => ({ at: v.createdAt, who: v.verifierName, what: v.type === "confirm" ? "✓ Confirmation" : v.type === "condition_update" ? `⟳ État : ${v.condition ? CONDITION[v.condition] : "—"} · ${v.availability ? AVAILABILITY[v.availability][0] : ""}` : "✎ Observation", text: v.observation, near: v.lat !== null ? `position jointe ±${Math.round(v.gpsAccuracy ?? 0)} m` : "", sync: v.syncStatus, color: v.type === "confirm" ? "var(--green)" : "var(--cyan)" })),
    ...reports.map(r => ({ at: r.createdAt, who: r.reporterName, what: "⚑ " + REPORT_TYPES[r.type].label, text: r.description, near: r.lat !== null ? `position jointe ±${Math.round(r.gpsAccuracy ?? 0)} m` : "", sync: r.syncStatus, color: "var(--orange)" }))
  ].sort((a, b) => b.at - a.at);

  return (
    <article className="feature-card" data-testid="resource-details">
      <div className="panel-title"><h4>{cat.icon} {res.name}</h4><button className="action" onClick={onClose} aria-label="Fermer">✕</button></div>
      <div className="dg-status-row" style={{ marginBottom: 8 }}>
        <TrustChip s={res.trustStatus} />
        {res.isDemo && <span className="pill demo">DÉMO</span>}
        <span className={"pill " + SYNC_LABEL[res.syncStatus][1]}>{res.syncStatus === "pending" ? "En attente de synchronisation" : SYNC_LABEL[res.syncStatus][0]}</span>
      </div>
      {t.warnings.map(w => <div key={w} className="warn-box red">⚠ {w}</div>)}

      {res.syncStatus === "conflict" && res.conflict && (
        <div className="warn-box red">
          <b>Conflit de modification</b> — la fiche a été modifiée ailleurs. Serveur : « {res.conflict.name} », {res.conflict.description || "sans description"}. Aucune version n'a été écrasée.
          <div className="feature-actions"><button onClick={async () => { await resolveConflict(res.id, "mine"); toast("Votre version sera renvoyée."); }}>Garder ma version</button><button className="secondary" onClick={async () => { await resolveConflict(res.id, "server"); toast("Version du serveur conservée."); }}>Garder la version du serveur</button></div>
        </div>
      )}
      {res.syncStatus === "rejected" && <div className="warn-box red">Refusé par le serveur : {res.syncError}</div>}

      <div className="data-row"><span>Catégorie</span><b>{cat.label} · {subtypeLabel(res.category, res.subtype)}</b></div>
      <div className="data-row"><span>Coordonnées</span><b>{formatCoord(res)}{res.gpsAccuracy != null ? ` (±${Math.round(res.gpsAccuracy)} m)` : ""}</b></div>
      <div className="data-row"><span>Distance depuis votre position</span><b style={{ color: "var(--gold)" }}>{dist !== null ? formatDistance(dist) : "Position inconnue"}</b></div>
      <div className="data-row"><span>État actuel</span><b>{CONDITION[res.condition]}</b></div>
      <div className="data-row"><span>Existence</span><b style={{ color: TRUST[res.trustStatus].color }}>{TRUST[res.trustStatus].label}</b></div>
      <div className="data-row"><span>Disponibilité actuelle</span><b style={{ color: AVAILABILITY[res.availability][1] }}>{AVAILABILITY[res.availability][0]}</b></div>
      {res.category === "water" && <div className="data-row"><span>Potabilité</span><b style={{ color: POTABILITY[res.potability][1] }}>{POTABILITY[res.potability][0]}</b></div>}
      <div className="data-row"><span>Confirmations indépendantes</span><b data-testid="confirm-count">{res.confirmations}</b></div>
      <div className="data-row"><span>Dernière vérification</span><b>{fmtDate(res.lastVerifiedAt)}</b></div>
      <div className="data-row"><span>Contributeur</span><b>{res.contributorId === me.id ? "Vous (" + res.contributorName + ")" : res.contributorName}</b></div>
      <div className="data-row"><span>Ajoutée le</span><b>{fmtDate(res.createdAt)}</b></div>
      {res.description && <p>{res.description}</p>}
      {res.observations && <p><i>{res.observations}</i></p>}
      {res.photo && <img className="photo-preview" src={res.photo} alt={"Photo de " + res.name} />}
      {res.category === "water" && <div className="warn-box">💧 {POTABILITY_NOTICE}</div>}

      <div className="feature-actions">
        <button onClick={onNavigate} data-testid="btn-navigate">➜ Naviguer vers la ressource</button>
        {res.contributorId === me.id && <button className="secondary" onClick={onEdit}>✎ Modifier la fiche</button>}
      </div>
      <VerificationPanel key={res.id} res={res} verifs={verifs} reports={reports} />

      <h4 style={{ marginTop: 18 }}>◷ Historique des contributions</h4>
      {history.length === 0 ? <p>Aucune confirmation ni signalement pour l'instant.</p> : (
        <div className="timeline">{history.map((h, i) => (
          <div className="timeline-item" key={i}><i className="timeline-dot" style={{ background: h.color, color: h.color }}></i>
            <div><b>{h.what}</b><p>{h.who}{h.near ? " · " + h.near : ""}{h.text ? " — " + h.text : ""}{h.sync === "pending" ? " · en attente de synchronisation" : h.sync === "rejected" ? " · refusé" : ""}</p></div>
            <time>{new Date(h.at).toLocaleDateString("fr-FR")}</time></div>
        ))}</div>
      )}
    </article>
  );
}
