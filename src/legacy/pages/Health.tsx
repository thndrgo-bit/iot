import { actions, S, useSim, r } from "../sim";
import { overall, Hero, Metric } from "../common";

function HeartChart() {
  const minScale = 60, maxScale = 120, width = 640, height = 195;
  const vis = S.heartHistory.slice(-S.heartRange);
  const pts = vis.map((v, i) => ({ x: i * (width / (vis.length - 1 || 1)), y: height - ((v - minScale) / (maxScale - minScale)) * height }));
  const d = pts.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ");
  const last = pts[pts.length - 1];
  const delta = vis[vis.length - 1] - vis[Math.max(0, vis.length - 5)];
  const trend = Math.abs(delta) < 3 ? ["● Stable", "var(--green)"] : delta > 0 ? ["↗ En hausse", "var(--orange)"] : ["↘ En baisse", "var(--cyan)"];
  return (
    <>
      <div className="heart-current"><div><span className="mini-label">Mesure actuelle</span><div className="heart-current-value" id="heartChartCurrent">{r(S.heart)} <small>BPM</small></div></div><div className="heart-trend" id="heartTrend" style={{ color: trend[1] }}>{trend[0]}</div></div>
      <div className="heart-chart-wrap">
        <div className="heart-y-labels"><span>120</span><span>100</span><span>80</span><span>60</span></div>
        <svg className="heart-chart" viewBox="0 0 640 220" preserveAspectRatio="none" role="img" aria-label="Courbe simulée de l'évolution du rythme cardiaque">
          <defs><linearGradient id="heartArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ff6874" stopOpacity=".30" /><stop offset="100%" stopColor="#ff6874" stopOpacity="0" /></linearGradient><filter id="heartGlow"><feGaussianBlur stdDeviation="3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
          <path className="heart-grid" d="M0 18H640M0 77H640M0 136H640M0 195H640" />
          <path id="heartAreaPath" className="heart-area" d={d + " L" + width + " " + height + " L0 " + height + " Z"} />
          <path id="heartLinePath" className="heart-line" d={d} />
          <circle id="heartLastDot" cx={last.x} cy={last.y} r="5" className="heart-last-dot" />
        </svg>
      </div>
      <div className="heart-x-labels"><span>Anciennes mesures</span><span>Dernière mesure</span></div>
      <div className="heart-stats"><div><span>Moyenne</span><b id="heartAverage">{r(vis.reduce((a, b) => a + b, 0) / vis.length)} BPM</b></div><div><span>Minimum</span><b id="heartMinimum">{Math.min(...vis)} BPM</b></div><div><span>Maximum</span><b id="heartMaximum">{Math.max(...vis)} BPM</b></div></div>
    </>
  );
}

export default function Health() {
  useSim();
  const o = overall();
  return (
    <section className="page active" id="health">
      <Hero icon="♡" title="Santé de l’explorateur" sub="SmartBand · Suivi simulé du rythme cardiaque, de la température cutanée et de l’activité" rightLabel="CAPTEUR PORTÉ" rightValue="SMARTBAND / 2040" />
      <div className="metrics">
        <Metric accent="#ff666d" head="Rythme cardiaque" icon="♡" id="heart2" value={o.hr} unit="BPM" status="Dans la plage simulée" />
        <Metric accent="#ff9b42" head="Température cutanée" icon="♨" id="skin2" value={o.skin} unit="°C" status="Stable" />
        <Metric accent="#35b9f5" head="Activité physique" icon="⌁" value="Marche" status="Activité détectée" />
      </div>
      <div className="detail-grid">
        <article className="detail-card heart-history-card">
          <div className="heart-chart-heading"><div><h4>♡ Évolution du rythme cardiaque</h4><div className="mini-label">Historique des 24 dernières mesures simulées · BPM</div></div><div style={{ display: "flex", gap: 5, alignItems: "center" }}><span className="live-chip"><i></i> SIMULATION</span></div></div>
          <div className="filter-tabs" id="heartRanges">
            {[24, 12, 6].map(n => <button key={n} className={S.heartRange === n ? "selected" : ""} data-range={n} onClick={() => actions.setHeartRange(n)}>{n} mesures</button>)}
          </div>
          <HeartChart />
          <div className="heart-chart-actions"><button type="button" id="heartWalkBtn" onClick={actions.heartWalk}>Simuler la marche</button><button type="button" className="secondary" id="heartRestBtn" onClick={actions.heartRest}>Simuler le repos</button><span id="heartScenarioLabel">{S.heartScenario}</span></div>
          <div className="data-row"><span>Dernière actualisation</span><b id="heartUpdated">{S.heartUpdated}</b></div><p className="chart-disclaimer">Données fictives pour démonstration du jumeau numérique. Ce graphique ne constitue pas un dispositif médical et ne permet pas de poser un diagnostic.</p>
        </article>
        <article className="detail-card"><h4>♨ Température cutanée</h4><div className="big-number" id="skinLarge">{o.skin} <small>°C</small></div><p>La température cutanée est suivie pour repérer une évolution inhabituelle. Elle ne remplace pas une mesure médicale.</p><div className="progress gold"><span style={{ width: "58%" }}></span></div><div className="data-row"><span>État du capteur</span><b style={{ color: "var(--green)" }}>Actif</b></div><div className="data-row"><span>Dernière mise à jour</span><b>À l'instant</b></div></article>
        <article className="detail-card"><h4>⌁ Activité de l'explorateur</h4><div className="data-row"><span>Activité détectée</span><b>Marche</b></div><div className="data-row"><span>Durée de déplacement</span><b>1 h 25 min</b></div><div className="data-row"><span>Distance enregistrée</span><b id="healthDistance">{o.km}</b></div><div className="data-row"><span>État du bracelet</span><b style={{ color: "var(--green)" }}>Connecté au SmartBag</b></div></article>
        <article className="detail-card"><h4>◈ État du SmartBand</h4><div className="device-status"><div className="device-icon">⌚</div><div><strong>SmartBand — unité SB-2040</strong><small>Synchronisation locale active · Batterie estimée 88 %</small></div><span className="pill green">En ligne</span></div><p>Les mesures de démonstration évoluent automatiquement. Les alertes sont des simulations destinées au prototype web.</p></article>
      </div>
    </section>
  );
}
