import { useState } from "react";
import { useGps } from "../shared/gps/gps";
import { toast } from "../shared/toast";
import { isOnline } from "../shared/connectivity";
import { CATEGORIES, CATEGORY_KEYS, CONDITION, AVAILABILITY, POTABILITY_NOTICE } from "./categories";
import { addResource, editResource, compressPhoto, type ResourceInput } from "./resourceService";
import type { Category, Resource } from "../shared/types";

const toLocalInput = (t: number) => { const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

export function AddResourceForm({ editing, picked, picking, onStartPicking, onDraft, onDone }: {
  editing: Resource | null; picked: { lat: number; lon: number } | null; picking: boolean;
  onStartPicking: () => void; onDraft: (p: { lat: number; lon: number } | null) => void; onDone: (id: string | null) => void;
}) {
  const gps = useGps();
  const [f, setF] = useState(() => ({
    name: editing?.name ?? "", category: (editing?.category ?? "water") as Category, subtype: editing?.subtype ?? "well",
    lat: editing ? String(editing.lat) : "", lon: editing ? String(editing.lon) : "",
    gpsAccuracy: editing?.gpsAccuracy ?? null as number | null,
    description: editing?.description ?? "", observations: editing?.observations ?? "",
    condition: editing?.condition ?? "unknown", availability: editing?.availability ?? "unknown",
    observedAt: toLocalInput(editing?.observedAt ?? Date.now()), photo: editing?.photo ?? null as string | null
  }));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof f>) => setF(s => ({ ...s, ...patch }));

  // A point chosen on the map fills the coordinates (manual position → accuracy unknown).
  const [lastPicked, setLastPicked] = useState(picked);
  if (picked !== lastPicked) { setLastPicked(picked); if (picked) set({ lat: picked.lat.toFixed(6), lon: picked.lon.toFixed(6), gpsAccuracy: null }); }

  function useGpsPosition() {
    const fix = gps.lastFix;
    if (!fix) { toast("Aucune position GPS disponible — choisissez sur la carte ou saisissez les coordonnées."); return; }
    set({ lat: fix.lat.toFixed(6), lon: fix.lon.toFixed(6), gpsAccuracy: fix.accuracy });
    onDraft({ lat: fix.lat, lon: fix.lon });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    const input: ResourceInput = {
      name: f.name, category: f.category, subtype: f.subtype, description: f.description.trim(), observations: f.observations.trim(),
      lat: parseFloat(f.lat.replace(",", ".")), lon: parseFloat(f.lon.replace(",", ".")), gpsAccuracy: f.gpsAccuracy,
      condition: f.condition as ResourceInput["condition"], availability: f.availability as ResourceInput["availability"],
      observedAt: new Date(f.observedAt).getTime() || Date.now(), photo: f.photo
    };
    try {
      if (editing) { await editResource(editing.id, input); toast("Fiche mise à jour" + (isOnline() ? "." : " — en attente de synchronisation.")); onDone(editing.id); }
      else { const r = await addResource(input); toast("Ressource ajoutée (non vérifiée)" + (r.isDemo ? " — DÉMO, reste locale." : isOnline() ? "." : " — enregistrée hors ligne, en attente de synchronisation.")); onDone(r.id); }
      onDraft(null);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }

  return (
    <form className="dg-form" onSubmit={submit} data-testid="add-form">
      <label>Nom de la ressource<input required value={f.name} onChange={e => set({ name: e.target.value })} maxLength={80} data-testid="res-name" /></label>
      <div className="row">
        <label>Catégorie<select value={f.category} data-testid="res-category" onChange={e => { const c = e.target.value as Category; set({ category: c, subtype: CATEGORIES[c].subtypes[0][0] }); }}>{CATEGORY_KEYS.map(k => <option key={k} value={k}>{CATEGORIES[k].icon} {CATEGORIES[k].label}</option>)}</select></label>
        <label>Type<select value={f.subtype} onChange={e => set({ subtype: e.target.value })}>{CATEGORIES[f.category].subtypes.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
      <div className="row">
        <label>Latitude<input required inputMode="decimal" value={f.lat} onChange={e => { set({ lat: e.target.value, gpsAccuracy: null }); }} data-testid="res-lat" /></label>
        <label>Longitude<input required inputMode="decimal" value={f.lon} onChange={e => { set({ lon: e.target.value, gpsAccuracy: null }); }} data-testid="res-lon" /></label>
      </div>
      <div className="feature-actions" style={{ marginTop: 0 }}>
        <button type="button" onClick={useGpsPosition} data-testid="res-use-gps">⌖ Ma position GPS</button>
        <button type="button" className={picking ? "" : "secondary"} onClick={onStartPicking}>{picking ? "Cliquez sur la carte…" : "◎ Choisir sur la carte"}</button>
        <span className="hint" style={{ alignSelf: "center" }}>Précision : {f.gpsAccuracy !== null ? `±${Math.round(f.gpsAccuracy)} m (GPS)` : "inconnue (saisie manuelle)"}</span>
      </div>
      <label>Description<textarea value={f.description} onChange={e => set({ description: e.target.value })} maxLength={600} /></label>
      <div className="row">
        <label>État de la ressource<select value={f.condition} onChange={e => set({ condition: e.target.value as any })}>{Object.entries(CONDITION).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Disponibilité<select value={f.availability} onChange={e => set({ availability: e.target.value as any })}>{Object.entries(AVAILABILITY).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
      <label>Date et heure de l'observation<input type="datetime-local" value={f.observedAt} onChange={e => set({ observedAt: e.target.value })} /></label>
      <label>Photo (facultative)<input type="file" accept="image/*" capture="environment" onChange={async e => { const file = e.target.files?.[0]; if (file) { try { set({ photo: await compressPhoto(file) }); } catch (x) { setErr((x as Error).message); } } }} /></label>
      {f.photo && <div><img className="photo-preview" src={f.photo} alt="Aperçu de la photo" /> <button type="button" className="action" onClick={() => set({ photo: null })}>Retirer</button></div>}
      <label>Observations complémentaires<textarea value={f.observations} onChange={e => set({ observations: e.target.value })} maxLength={600} /></label>
      {f.category === "water" && <div className="warn-box">💧 {POTABILITY_NOTICE}</div>}
      {err && <p className="err" role="alert">{err}</p>}
      <div className="feature-actions">
        <button type="submit" disabled={busy} data-testid="res-save">{editing ? "Enregistrer les modifications" : "Ajouter la ressource"}</button>
        <button type="button" className="secondary" onClick={() => { onDraft(null); onDone(editing?.id ?? null); }}>Annuler</button>
      </div>
      <p className="hint">{editing ? "Modification envoyée avec la version d'origine : en cas de conflit, les deux versions sont conservées." : "Enregistrée immédiatement sur cet appareil, statut NON VÉRIFIÉE. Internet n'est pas nécessaire."}</p>
    </form>
  );
}
