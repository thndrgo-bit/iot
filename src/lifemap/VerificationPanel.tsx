import { useState } from "react";
import { getIdentity } from "../shared/identity";
import { canConfirm, canReport } from "../shared/trust";
import { toast } from "../shared/toast";
import { isOnline } from "../shared/connectivity";
import { useGps } from "../shared/gps/gps";
import { AVAILABILITY, CONDITION, REPORT_TYPES } from "./categories";
import { confirmResource, reportResource, addVerification } from "./resourceService";
import type { Report, ReportType, Resource, Verification } from "../shared/types";

type Mode = null | "confirm" | "report" | "update" | "observe";
const pendingNote = (r: Resource) => r.isDemo ? " (DÉMO — local)" : isOnline() ? "" : " — en attente de synchronisation";

export function VerificationPanel({ res, verifs, reports }: { res: Resource; verifs: Verification[]; reports: Report[] }) {
  const me = getIdentity(), gps = useGps();
  const [mode, setMode] = useState<Mode>(null);
  const [text, setText] = useState("");
  const [rtype, setRtype] = useState<ReportType>("nonexistent");
  const [cond, setCond] = useState<Resource["condition"]>(res.condition);
  const [avail, setAvail] = useState<Resource["availability"]>(res.availability);
  const [err, setErr] = useState<string | null>(null);
  const conf = canConfirm(res, verifs, me.id);
  const types = (Object.keys(REPORT_TYPES) as ReportType[]).filter(t => !REPORT_TYPES[t].only || REPORT_TYPES[t].only === res.category);
  const close = () => { setMode(null); setText(""); setErr(null); };

  async function run(fn: () => Promise<unknown>, ok: string) {
    setErr(null);
    try { await fn(); toast(ok + pendingNote(res)); close(); } catch (x) { setErr((x as Error).message); }
  }

  return (
    <div>
      <div className="feature-actions">
        <button className="go" disabled={!conf.ok} title={conf.reason} onClick={() => setMode("confirm")} data-testid="btn-confirm">✓ Confirmer</button>
        <button className="danger" onClick={() => { setMode("report"); setRtype(types[0]); }} data-testid="btn-report">⚑ Signaler</button>
        <button className="secondary" onClick={() => setMode("update")}>⟳ Mettre à jour l'état</button>
        <button className="secondary" onClick={() => setMode("observe")}>✎ Ajouter une observation</button>
      </div>
      {!conf.ok && <p className="chart-disclaimer" data-testid="confirm-blocked">{conf.reason}</p>}

      {mode && (
        <div className="dg-form" style={{ marginTop: 12, padding: 12, border: "1px solid var(--line)", borderRadius: 10, background: "#ffffff05" }}>
          {mode === "confirm" && <>
            <b style={{ fontSize: 12 }}>Confirmer que cette ressource existe</b>
            <label>Observation (facultative)<textarea value={text} onChange={e => setText(e.target.value)} /></label>
            {res.category === "water" && <div className="warn-box">Vous confirmez l'existence du point d'eau, pas sa potabilité.</div>}
          </>}
          {mode === "report" && <>
            <label>Type de signalement<select value={rtype} onChange={e => setRtype(e.target.value as ReportType)} data-testid="report-type">{types.map(t => <option key={t} value={t} disabled={!canReport(reports, me.id, t).ok}>{REPORT_TYPES[t].label}{!canReport(reports, me.id, t).ok ? " (déjà signalé)" : ""}</option>)}</select></label>
            <label>Détails<textarea value={text} onChange={e => setText(e.target.value)} /></label>
          </>}
          {mode === "update" && <div className="row">
            <label>État<select value={cond} onChange={e => setCond(e.target.value as any)}>{Object.entries(CONDITION).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label>Disponibilité<select value={avail} onChange={e => setAvail(e.target.value as any)}>{Object.entries(AVAILABILITY).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label style={{ gridColumn: "1/-1" }}>Commentaire<textarea value={text} onChange={e => setText(e.target.value)} /></label>
          </div>}
          {mode === "observe" && <label>Nouvelle observation<textarea required value={text} onChange={e => setText(e.target.value)} /></label>}
          <p className="hint">{gps.lastFix ? `Votre position (±${Math.round(gps.lastFix.accuracy ?? 0)} m) sera jointe comme preuve de proximité — elle ne prouve pas l'existence de la ressource.` : "GPS indisponible : aucune preuve de proximité ne sera jointe."}</p>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="feature-actions" style={{ marginTop: 0 }}>
            <button data-testid="verif-submit" onClick={() => {
              if (mode === "confirm") void run(() => confirmResource(res, text), "Confirmation enregistrée");
              else if (mode === "report") void run(() => reportResource(res, rtype, text), "Signalement enregistré");
              else if (mode === "update") void run(() => addVerification(res, { type: "condition_update", observation: text, condition: cond, availability: avail }), "État mis à jour");
              else if (text.trim()) void run(() => addVerification(res, { type: "observation", observation: text.trim(), condition: null, availability: null }), "Observation ajoutée");
              else setErr("Écrivez une observation.");
            }}>Valider</button>
            <button className="secondary" onClick={close}>Annuler</button>
          </div>
        </div>
      )}
    </div>
  );
}
