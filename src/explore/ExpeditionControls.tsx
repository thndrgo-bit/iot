import { useState } from "react";
import { startExpedition, pauseExpedition, resumeExpedition, stopExpedition } from "./expeditionService";
import { activateTrailBack } from "./exploreStore";
import { useGps } from "../shared/gps/gps";
import { toast } from "../shared/toast";
import { Modal } from "../shared/ui";
import type { Expedition } from "../shared/types";

/** START / PAUSE / RESUME / STOP / RETURN. State machine: idle → recording ⇄ paused → completed. */
export function ExpeditionControls({ active, returnable }: { active: Expedition | null; returnable: Expedition | null }) {
  const gps = useGps();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [confirmStop, setConfirmStop] = useState(false);
  const status = active?.status ?? "idle";

  async function onStart() {
    const exp = await startExpedition(name);
    setNaming(false); setName("");
    toast(exp.pointCount ? "Expédition démarrée — point de départ enregistré." : "Expédition démarrée — en attente du premier point GPS.");
  }
  async function onReturn() {
    if (!returnable) return;
    const ok = await activateTrailBack(returnable.id);
    toast(ok ? "TrailBack activé : suivez le trajet en sens inverse." : "Pas assez de points enregistrés pour un trajet retour.");
  }

  return (
    <>
      <div className="exp-controls" role="group" aria-label="Contrôles de l'expédition">
        <button onClick={() => { setName("Expédition du " + new Date().toLocaleDateString("fr-FR")); setNaming(true); }} disabled={status !== "idle"} data-testid="btn-start"><span>▶</span>START</button>
        <button onClick={async () => { await pauseExpedition(); toast("Enregistrement en pause — le trajet est conservé."); }} disabled={status !== "recording"} data-testid="btn-pause"><span>❚❚</span>PAUSE</button>
        <button onClick={async () => { await resumeExpedition(); toast("Enregistrement repris."); }} disabled={status !== "paused"} data-testid="btn-resume"><span>⟳</span>RESUME</button>
        <button className="stop" onClick={() => setConfirmStop(true)} disabled={status === "idle"} data-testid="btn-stop"><span>■</span>STOP</button>
        <button className="return" onClick={onReturn} disabled={!returnable || returnable.pointCount < 2} data-testid="btn-return" title={!returnable ? "Aucun trajet enregistré" : ""}><span>↶</span>RETURN</button>
      </div>
      {status === "idle" && gps.status !== "fix" && <p className="chart-disclaimer">Le point de départ sera enregistré dès le premier signal GPS.</p>}

      {naming && (
        <Modal onClose={() => setNaming(false)}>
          <h4>▶ Nouvelle expédition</h4>
          <form className="dg-form" onSubmit={e => { e.preventDefault(); void onStart(); }}>
            <label>Nom de l'expédition<input autoFocus value={name} onChange={e => setName(e.target.value)} maxLength={80} data-testid="exp-name" /></label>
            <p className="hint">Position de départ : {gps.lastFix ? `${gps.lastFix.lat.toFixed(5)}, ${gps.lastFix.lon.toFixed(5)} (±${Math.round(gps.lastFix.accuracy ?? 0)} m)` : "en attente du GPS"}</p>
            <div className="feature-actions"><button type="submit" data-testid="exp-confirm">Démarrer l'enregistrement</button><button type="button" className="secondary" onClick={() => setNaming(false)}>Annuler</button></div>
          </form>
        </Modal>
      )}
      {confirmStop && (
        <Modal onClose={() => setConfirmStop(false)}>
          <h4>■ Terminer l'expédition ?</h4>
          <p>Le trajet complet est conservé dans l'historique et reste disponible pour TrailBack et l'export.</p>
          <div className="feature-actions"><button className="danger" data-testid="stop-confirm" onClick={async () => { await stopExpedition(); setConfirmStop(false); toast("Expédition terminée et enregistrée."); }}>Terminer</button><button className="secondary" onClick={() => setConfirmStop(false)}>Continuer l'expédition</button></div>
        </Modal>
      )}
    </>
  );
}
