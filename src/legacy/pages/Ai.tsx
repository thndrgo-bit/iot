import { useSim } from "../sim";
import { overall, Hero } from "../common";

export default function Ai() {
  useSim();
  const o = overall(), d = o.d;
  return (
    <section className="page active" id="ai">
      <Hero icon="✧" title="Desert AI — Centre d'analyse intelligente" sub="Interprétation des données du SmartBand et du SmartBag" rightLabel="ASSISTANT IA" rightValue="ANALYSE ACTIVE" />
      <div className="detail-grid">
        <article className="detail-card"><h4>✧ Indice de vigilance (simulation)</h4><div className="risk-meter"><div className="risk-circle" id="riskScore">{d.score}%</div><div><b id="riskTitle">{d.score >= 60 ? "Vigilance élevée" : d.score >= 30 ? "Vigilance modérée" : "Vigilance faible"}</b><p id="riskText">{o.safe ? "La température extérieure est élevée. Surveillez les ressources et l'évolution des mesures." : o.msg + ". Le système recommande une pause à l'abri et une vérification des ressources."}</p></div></div></article>
        <article className="detail-card"><h4>◉ État de l'analyse</h4><div className="data-row"><span>Données SmartBand</span><b style={{ color: "var(--green)" }}>Reçues</b></div><div className="data-row"><span>Données SmartBag</span><b style={{ color: "var(--green)" }}>Reçues</b></div><div className="data-row"><span>Analyse des tendances</span><b style={{ color: "var(--green)" }}>En cours</b></div><div className="data-row"><span>Mode de fonctionnement</span><b>Simulation locale</b></div></article>
      </div>
      <div className="detail-grid three">
        <article className="detail-card"><h4>♨ Risque thermique</h4><div className="big-number" style={{ color: o.heatColor }} id="aiHeatRisk">{o.heatWord}</div><p id="aiHeatText">Température extérieure simulée : {o.t} °C. {d.heatLevel === "normal" ? "Conditions supportables." : "L'IA signale une vigilance renforcée."}</p></article>
        <article className="detail-card"><h4>💧 Autonomie des ressources</h4><div className="big-number" id="aiWater">{o.water} <small>% d'eau</small></div><p>Réserve disponible selon les données simulées du SmartBag.</p></article>
        <article className="detail-card"><h4>⌖ Orientation</h4><div className="big-number" style={{ color: "var(--green)" }}>Stable</div><p>Le trajet est enregistré. PathMemory peut afficher le parcours précédent.</p></article>
      </div>
      <article className="detail-card"><h4>☼ Recommandations de Desert AI</h4>
        <div className="recommendation"><strong>01 · Gestion de la chaleur</strong><p>Privilégier une zone ombragée et limiter l'effort pendant les périodes les plus chaudes.</p></div>
        <div className="recommendation"><strong>02 · Surveillance des réserves</strong><p>Vérifier régulièrement la quantité d'eau restante et planifier les ressources.</p></div>
        <div className="recommendation"><strong>03 · Préparation à la perte de réseau</strong><p>Conserver le parcours dans la mémoire locale et vérifier que le GPS reste disponible.</p></div>
      </article>
    </section>
  );
}
