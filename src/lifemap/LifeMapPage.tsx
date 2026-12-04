import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../shared/db";
import { useGps, startGps } from "../shared/gps/gps";
import { useDemo } from "../shared/demo";
import { haversine, formatDistance } from "../shared/geo";
import { FeatureHero, Metric } from "../legacy/common";
import { StatusPills, DemoBanner, DemoToggle } from "../shared/ui";
import { go } from "../app/nav";
import { navigateTo } from "../explore/exploreStore";
import { CATEGORIES, CATEGORY_KEYS, TRUST, POTABILITY_NOTICE } from "./categories";
import { ResourceMap } from "./ResourceMap";
import { ResourceDetails, TrustChip } from "./ResourceDetails";
import { AddResourceForm } from "./AddResourceForm";
import type { Category, Resource, TrustStatus } from "../shared/types";

export default function LifeMapPage() {
  const gps = useGps(), demo = useDemo();
  useEffect(() => { startGps(); }, []);
  const all = useLiveQuery(() => db.resources.toArray(), []) ?? [];
  const [cat, setCat] = useState<Category | "all">("all");
  const [trust, setTrust] = useState<TrustStatus | "all">("all");
  const [q, setQ] = useState("");
  const [nearby, setNearby] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<null | { editing: Resource | null }>(null);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<{ lat: number; lon: number } | null>(null);
  const f = gps.lastFix;

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = all.filter(r => (demo.on || !r.isDemo)
      && (cat === "all" || r.category === cat)
      && (trust === "all" || r.trustStatus === trust)
      && (!needle || r.name.toLowerCase().includes(needle) || CATEGORIES[r.category].label.toLowerCase().includes(needle) || r.description.toLowerCase().includes(needle)));
    const withDist = list.map(r => ({ r, d: f ? haversine(f, r) : null }));
    if (nearby && f) withDist.sort((a, b) => (a.d ?? 0) - (b.d ?? 0));
    else withDist.sort((a, b) => b.r.updatedAt - a.r.updatedAt);
    return withDist;
  }, [all, cat, trust, q, nearby, f, demo.on]);

  const selected = all.find(r => r.id === selectedId) ?? null;
  const counts = useMemo(() => {
    const shown = all.filter(r => demo.on || !r.isDemo);
    return { total: shown.length, water: shown.filter(r => r.category === "water").length, verified: shown.filter(r => r.trustStatus === "VERIFIED" || r.trustStatus === "COMMUNITY_CONFIRMED").length, danger: shown.filter(r => r.category === "danger" || r.trustStatus === "REPORTED_DANGEROUS").length, pending: shown.filter(r => r.syncStatus === "pending").length };
  }, [all, demo.on]);
  const nearest = visible.filter(v => v.d !== null && v.r.category === "water" && v.r.trustStatus !== "REPORTED_DANGEROUS").sort((a, b) => a.d! - b.d!)[0];
  const onSelect = useCallback((id: string) => { setSelectedId(id); setForm(null); setPicking(false); }, []);

  return (
    <section className="page active" id="lifemap">
      <FeatureHero icon="✦" title="LifeMap — Ressources vitales du désert" sub="Carte collaborative des points d'eau, abris, secours, ravitaillements et dangers. Consultable et modifiable hors ligne." rightLabel="CARTE COLLABORATIVE" rightValue={`${counts.total} RESSOURCES`} extra={<DemoToggle />} />
      <DemoBanner />
      <StatusPills />

      <div className="metrics">
        <Metric accent="#C6AB80" head="Ressources connues" icon="✦" value={counts.total} status="Disponibles hors ligne" />
        <Metric accent="#35b9f5" head="Points d'eau" icon="💧" value={counts.water} status="Potabilité jamais garantie" />
        <Metric accent="#42d58a" head="Confirmées" icon="✓" value={counts.verified} status="Par la communauté" />
        <Metric accent="#ff5d61" head="Dangers signalés" icon="⚠" value={counts.danger} status="À éviter" />
        <Metric accent="#f6b94b" head="Eau la plus proche" icon="⌖" value={nearest ? formatDistance(nearest.d!) : "—"} status={nearest ? nearest.r.name : f ? "Aucune connue" : "Position inconnue"} />
        <Metric accent="#9b79ff" head="En attente de synchro" icon="⟳" value={counts.pending} status={counts.pending ? "Envoi au retour du réseau" : "À jour"} />
      </div>

      <div className="lifemap-layout">
        <article className="feature-card">
          <div className="panel-title"><h4>✦ Carte des ressources</h4><button className="action" onClick={() => { setForm({ editing: null }); setSelectedId(null); setPicked(null); }} data-testid="btn-add">＋ Ajouter une ressource</button></div>
          <div className="filter-tabs" role="tablist" aria-label="Catégories">
            <button className={cat === "all" ? "selected" : ""} onClick={() => setCat("all")}>Toutes</button>
            {CATEGORY_KEYS.map(k => <button key={k} className={cat === k ? "selected" : ""} onClick={() => setCat(k)} data-testid={"filter-" + k}>{CATEGORIES[k].icon} {CATEGORIES[k].label}</button>)}
          </div>
          <div className="search-row" style={{ marginBottom: 12 }}>
            <input className="dg-input" type="search" placeholder="Rechercher par nom ou catégorie…" value={q} onChange={e => setQ(e.target.value)} data-testid="search" />
            <select className="dg-input" style={{ flex: "0 0 auto", width: "auto" }} value={trust} onChange={e => setTrust(e.target.value as any)} aria-label="Statut de confiance">
              <option value="all">Tous les statuts</option>{(Object.keys(TRUST) as TrustStatus[]).map(s => <option key={s} value={s}>{TRUST[s].label}</option>)}
            </select>
            <div className="filter-tabs" style={{ margin: 0 }}><button className={nearby ? "selected" : ""} disabled={!f} title={!f ? "Position GPS nécessaire" : ""} onClick={() => setNearby(!nearby)}>⌖ À proximité</button></div>
          </div>
          <ResourceMap resources={visible.map(v => v.r)} selectedId={selectedId} onSelect={onSelect} picking={picking} draft={form ? picked : null}
            onPick={(lat, lon) => { setPicked({ lat, lon }); setPicking(false); }} />
        </article>

        <div className="side-stack">
          {form ? (
            <article className="feature-card">
              <h4>{form.editing ? "✎ Modifier la ressource" : "＋ Nouvelle ressource"}</h4>
              <AddResourceForm key={form.editing?.id ?? "new"} editing={form.editing} picked={picked} picking={picking}
                onStartPicking={() => setPicking(p => !p)} onDraft={setPicked}
                onDone={id => { setForm(null); setPicking(false); setPicked(null); if (id) setSelectedId(id); }} />
            </article>
          ) : selected ? (
            <ResourceDetails res={selected} onClose={() => setSelectedId(null)} onEdit={() => { setForm({ editing: selected }); setPicked(null); }}
              onNavigate={() => { navigateTo({ lat: selected.lat, lon: selected.lon, name: selected.name, resourceId: selected.id }); go("explore"); }} />
          ) : (
            <article className="feature-card">
              <h4>▤ Ressources {nearby ? "les plus proches" : "récentes"} <small style={{ color: "var(--muted)", fontWeight: 400 }}>({visible.length})</small></h4>
              {visible.length === 0 ? <p>Aucune ressource ne correspond. {!demo.on && all.length === 0 ? "Ajoutez-en une, ou activez le mode démo pour voir des exemples fictifs." : ""}</p> : (
                <div className="res-list" data-testid="res-list">
                  {visible.map(({ r, d }) => (
                    <button key={r.id} className={"res-item" + (r.id === selectedId ? " sel" : "")} onClick={() => onSelect(r.id)} style={{ ["--ring" as any]: TRUST[r.trustStatus].color }}>
                      <span className="ico">{CATEGORIES[r.category].icon}</span>
                      <span><b>{r.name}{r.isDemo ? " · DÉMO" : ""}</b><small><TrustChip s={r.trustStatus} /> {r.syncStatus === "pending" ? "· en attente de synchro" : ""}</small></span>
                      <span className="dist">{d !== null ? formatDistance(d) : ""}</span>
                    </button>
                  ))}
                </div>
              )}
            </article>
          )}
          <article className="feature-card">
            <h4>◉ Règles de confiance</h4>
            <p>1 contribution : <b>non vérifiée</b> · 1 confirmation indépendante : <b>confirmée par la communauté</b> · 3 et plus : <b>vérifiée</b>. Signalements contradictoires : <b>contestée</b>. Pas de confirmation récente : <b>expirée</b>. Problème de sécurité signalé par plusieurs explorateurs : <b>signalée dangereuse</b>.</p>
            <p>On ne peut ni confirmer sa propre contribution, ni confirmer deux fois. La position GPS jointe est une preuve de proximité, pas une preuve d'existence.</p>
            <div className="warn-box">💧 {POTABILITY_NOTICE}</div>
          </article>
        </div>
      </div>
    </section>
  );
}
