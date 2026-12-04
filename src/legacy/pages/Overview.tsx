import { actions, S, useSim, gpsPointCount, r } from "../sim";
import { overall, alertColor, LegacyRouteSvg, Metric } from "../common";

export default function Overview({ go }: { go: (p: string) => void }) {
  useSim();
  const o = overall(), d = o.d;
  return (
    <section className="page active" id="overview">
      <div className="hero"><div className="explorer">🧭</div><div><h3>Explorateur : <span id="safety" style={{ color: o.safe ? undefined : "var(--orange)" }}>{o.safe ? "En sécurité ✓" : "Vigilance requise ⚠"}</span></h3><p id="heroMessage">{o.msg}</p></div><div className="hero-right">MODE EXPÉDITION<b>DESERT / 2040</b></div></div>
      <div className="metrics">
        <Metric accent="#ff666d" head="Rythme cardiaque" icon="♡" id="heart" value={o.hr} unit="BPM" status="Normal" />
        <Metric accent="#ff9b42" head="Température cutanée" icon="♨" id="skin" value={o.skin} unit="°C" status="Normale" />
        <Metric accent="#ffc14f" head="Température extérieure" icon="☀" id="outside" value={o.t} unit="°C" status={d.heatLevel === "critical" ? "Critique" : d.heatLevel === "high" ? "Élevée" : "Normale"} />
        <Metric accent="#35b9f5" head="Réserve d'eau" icon="💧" id="water" value={o.water} unit="%" status={d.waterLevel === "critical" ? "Critique" : d.waterLevel === "low" ? "Basse" : "Suffisante"} />
        <Metric accent="#42d58a" head="Batterie SmartBag" icon="▣" id="battery" value={r(S.battery)} unit="%" status="Bonne" />
        <Metric accent="#9b79ff" head="Énergie solaire" icon="▤" id="solar" value={r(S.solar)} unit="%" status="Active" />
      </div>

      <div className="content-grid">
        <article className="panel">
          <div className="panel-title"><h3><span>⌖</span>Carte GPS & trajet</h3><span className="pill">Position simulée</span></div>
          <div className="map">
            <span className="map-label">N ↑ &nbsp; SECTEUR D'EXPLORATION</span>
            <LegacyRouteSvg filterId="glow" />
            <div className="map-legend"><span><i className="legend-line"></i>Trajet enregistré</span><span><i className="legend-blue"></i>Position actuelle</span><span>⚑ Point de départ</span></div>
          </div>
          <div className="map-footer"><span>Distance parcourue <b id="distance">{o.km}</b></span><span>Durée <b>1 h 25 min</b></span><span>Points GPS <b id="points">{gpsPointCount()}</b></span></div>
        </article>
        <div className="right-stack">
          <article className="panel path-card">
            <div className="panel-title"><h3><span>⌑</span>PathMemory AI</h3><span className="pill gold">Parcours enregistré</span></div>
            <p>Votre trajet est mémorisé localement. Vous pouvez consulter le chemin parcouru et demander un guidage vers un point connu.</p>
            <button className="action" id="returnBtn" onClick={actions.returnHome}>↶ &nbsp; Retour au point de départ</button>
          </article>
          <article className="panel ai-card">
            <div className="panel-title"><h3><span style={{ color: "#9b79ff" }}>✧</span>Analyse intelligente – Desert AI</h3><span className={o.safe ? "pill green" : "pill"} id="aiStatus" style={{ color: o.safe ? undefined : "var(--red)" }}>{o.safe ? "Analyse en cours" : "Risque détecté"}</span></div>
            <div className="ai-content"><div className="bulb">☼</div><p id="aiMessage">{o.ai}</p><div className="spark"></div></div>
          </article>
        </div>
      </div>

      <div className="bottom-grid">
        <article className="panel">
          <div className="panel-title"><h3>✣ État des communications</h3><span className={S.offline ? "pill" : "pill green"} id="networkState">{S.offline ? "Mode hors ligne" : "Réseaux actifs"}</span></div>
          <div className="comm-items">
            <div className="comm"><div className="big">ᛒ</div><b>Bluetooth</b><small id="bt">{S.offline ? "● Local" : "● Connecté"}</small></div>
            <div className="comm"><div className="big">⌁</div><b>LoRa</b><small id="lora">{S.offline ? "● En attente" : "● Connecté"}</small></div>
            <div className="comm"><div className="big">◈</div><b>Satellite</b><small id="sat" style={{ color: S.offline ? "var(--orange)" : "var(--green)" }}>{S.offline ? "● Indisponible" : "● Actif"}</small></div>
          </div>
          <div className="controls"><button id="offlineBtn" onClick={actions.offlineMode}>Simuler perte de réseau</button><button id="onlineBtn" onClick={actions.onlineMode}>Rétablir réseau</button></div>
        </article>
        <article className="panel">
          <div className="panel-title"><h3>♟ Alertes récentes</h3><button className="action" id="allAlerts" onClick={() => go("alerts")}>Voir tout →</button></div>
          <div className="alert-list" id="alertList">
            {S.alerts.length ? S.alerts.slice(0, 8).map((a, i) => (
              <div className="alert" key={i}><span className="alert-icon">{a.type === "ok" ? "●" : "⚠"}</span><div><strong style={{ color: alertColor(a.type) }}>{a.title}</strong><p>{a.detail}</p></div><time>{a.time}</time></div>
            )) : <p>Aucune alerte.</p>}
          </div>
          <div className="controls"><button id="heatBtn" onClick={actions.simulateHeat}>Simuler chaleur excessive</button><button id="sosBtn" onClick={actions.simulateSOS}>Simuler SOS</button></div>
        </article>
        <article className="panel bag-card">
          <div className="bag-art" role="img" aria-label="Sac à dos d'expédition"></div>
          <div className="bag-info"><h3>SmartBag <span className="pill green">Connecté</span></h3><p><span>✓</span>Panneaux solaires : actifs</p><p><span>✓</span>Qualité de l'air : bonne</p><p><span>✓</span>État du sac : optimal</p><p><span>✓</span>Mémoire locale : active</p></div>
        </article>
      </div>
    </section>
  );
}
