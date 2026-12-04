import { actions, S, useSim } from "../sim";
import { alertColor, alertLabel, Hero, Metric } from "../common";

const FILTERS = [["all", "Tout"], ["warn", "Alertes"], ["ok", "Informations"], ["critical", "Critiques"]] as const;

export default function Alerts() {
  useSim();
  const rows = S.alerts.filter(a => S.alertFilter === "all" || a.type === S.alertFilter);
  return (
    <section className="page active" id="alerts">
      <Hero icon="♟" title="Centre des alertes & événements" sub="Notifications du système et journal des situations détectées" rightLabel="SUPERVISION" rightValue="ALERT CENTER" />
      <div className="metrics">
        <Metric accent="#ff9b42" head="Alertes actives" id="activeAlerts" value={S.alerts.filter(a => a.type !== "ok").length} status="À surveiller" />
        <Metric accent="#42d58a" head="Équipements connectés" value={<>2 <small>/ 2</small></>} status="Tous opérationnels" />
        <article className="metric" style={{ ["--accent" as any]: "#35b9f5" }}><div className="metric-head">Dernier événement</div><div className="metric-value" style={{ fontSize: 18 }}>Maintenant</div><div className="status">Journal actualisé</div></article>
      </div>
      <article className="detail-card">
        <div className="panel-title"><h4>▤ Journal des événements</h4><span className="pill">Données de démonstration</span></div>
        <div className="filter-tabs">{FILTERS.map(([k, label]) => <button key={k} className={S.alertFilter === k ? "selected" : ""} data-filter={k} onClick={() => actions.setAlertFilter(k)}>{label}</button>)}</div>
        <div className="data-row"><span>État de traitement</span><b id="alertStatus">{S.alerts.length ? "Événements à consulter" : "Aucune alerte active"}</b></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>Événement</th><th>Détail</th><th>Heure</th><th>Type</th></tr></thead>
          <tbody id="alertTable">
            {S.alerts.length ? rows.map((a, i) => <tr key={i} data-type={a.type}><td>{a.title}</td><td>{a.detail}</td><td>{a.time}</td><td style={{ color: alertColor(a.type) }}>{alertLabel(a.type)}</td></tr>)
              : <tr><td colSpan={4}>Aucun événement enregistré.</td></tr>}
          </tbody></table></div>
        <div className="controls"><button id="heatBtn2" onClick={actions.simulateHeat}>Simuler chaleur excessive</button><button id="sosBtn2" onClick={actions.simulateSOS}>Simuler une urgence SOS</button><button id="offlineBtn2" onClick={actions.offlineMode}>Simuler perte de réseau</button><button className="secondary" id="ackAlerts" onClick={actions.ackAlerts}>Marquer les alertes comme traitées</button></div>
      </article>
    </section>
  );
}
