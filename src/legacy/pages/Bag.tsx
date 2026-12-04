import { S, useSim, r, clamp } from "../sim";
import { overall, Hero, Metric } from "../common";

const w = (p: number) => ({ width: clamp(p, 0, 100) + "%" });

export default function Bag() {
  useSim();
  const o = overall();
  return (
    <section className="page active" id="bag">
      <Hero icon="▣" title="SmartBag — Gestion des ressources" sub="Surveillance des réserves, de l'énergie et de l'environnement" rightLabel="ÉQUIPEMENT EMBARQUÉ" rightValue="SMARTBAG / 2040" />
      <div className="metrics">
        <Metric accent="#35b9f5" head="Réserve d'eau" icon="💧" id="water2" value={o.water} unit="%" status="Réserve disponible" />
        <Metric accent="#42d58a" head="Batterie" icon="▣" id="battery2" value={r(S.battery)} unit="%" status="Autonomie estimée bonne" />
        <Metric accent="#9b79ff" head="Énergie solaire" icon="▤" id="solar2" value={r(S.solar)} unit="%" status="Production active" />
      </div>
      <div className="detail-grid">
        <article className="detail-card"><h4>💧 Réserves d'eau</h4><div className="big-number" id="waterLarge">{o.water} <small>% restant</small></div><div className="progress"><span id="waterBar" style={w(S.water)}></span></div><p>Le niveau est simulé comme une réserve embarquée. Une alerte peut être déclenchée lorsque le seuil configuré est atteint.</p><div className="data-row"><span>Seuil d'alerte du prototype</span><b>25 %</b></div></article>
        <article className="detail-card"><h4>☼ Gestion de l'énergie</h4><div className="data-row"><span>Batterie principale</span><b id="batteryLabel">{r(S.battery)} %</b></div><div className="progress green"><span id="batteryBar" style={w(S.battery)}></span></div><div className="data-row"><span>Énergie solaire disponible</span><b id="solarLabel">{r(S.solar)} %</b></div><div className="progress gold"><span id="solarBar" style={w(S.solar)}></span></div><p>Les panneaux solaires contribuent à recharger la batterie lorsque les conditions le permettent.</p></article>
        <article className="detail-card"><h4>◉ Capteurs environnementaux</h4><div className="data-row"><span>Température extérieure</span><b id="bagTemp">{o.t} °C</b></div><div className="data-row"><span>Qualité de l'air</span><b style={{ color: "var(--green)" }}>Bonne</b></div><div className="data-row"><span>Détection poussière</span><b>Faible</b></div><div className="data-row"><span>État des capteurs</span><b style={{ color: "var(--green)" }}>Opérationnels</b></div></article>
        <article className="detail-card"><h4>▣ État physique du sac</h4><div className="device-status"><div className="device-icon">🎒</div><div><strong>SmartBag — unité BG-2040</strong><small>GPS, mémoire locale et panneau solaire</small></div><span className="pill green">Optimal</span></div><div className="data-row"><span>Mémoire du trajet</span><b style={{ color: "var(--green)" }}>Enregistrement actif</b></div><div className="data-row"><span>Communication SmartBand</span><b style={{ color: "var(--green)" }}>Bluetooth actif</b></div></article>
      </div>
    </section>
  );
}
