import { actions, S, useSim, gpsPointCount } from "../sim";
import { overall, Hero, LegacyRouteSvg } from "../common";

export default function Gps() {
  useSim();
  const o = overall(), pts = gpsPointCount();
  return (
    <section className="page active" id="gps">
      <Hero icon="⌖" title="GPS Tracking & PathMemory AI" sub="Historique du parcours et mémoire locale de navigation" rightLabel="NAVIGATION" rightValue="MODE GPS" />
      <div className="detail-grid">
        <article className="detail-card" style={{ gridColumn: "1/-1" }}><div className="panel-title"><h4>⌖ Carte du parcours enregistré</h4><span className="pill green" id="gpsMode">GPS disponible</span></div>
          <div className="map large"><span className="map-label">SECTEUR D'EXPLORATION · N ↑</span><LegacyRouteSvg filterId="routeGlow" /><div className="map-legend"><span><i className="legend-line"></i>Trajet mémorisé</span><span><i className="legend-blue"></i>Position actuelle</span><span>⚑ Point de départ</span></div></div>
          <div className="map-footer"><span>Distance <b id="gpsDistance">{o.km}</b></span><span>Durée <b id="gpsDuration">1 h 25 min</b></span><span>Points mémorisés <b id="gpsPoints">{pts}</b></span></div>
          <div className="feature-actions"><button id="gpsRecord" onClick={actions.gpsRecord}>● Enregistrer un point</button><button className="secondary" id="gpsPause" onClick={actions.gpsPause}>{S.gpsRecording ? "Mettre en pause" : "Reprendre l’enregistrement"}</button><button className="secondary" id="gpsExport" onClick={actions.gpsExport}>Exporter le résumé</button></div>
          <p className="chart-disclaimer" id="gpsRecordState">{S.gpsRecordState}</p>
        </article>
      </div>
      <div className="detail-grid three">
        <article className="detail-card"><h4>◉ Position actuelle</h4><div className="big-number" style={{ fontSize: 19 }} id="gpsPosition">Secteur Nord-Est</div><p>Coordonnées GPS fictives pour le prototype — aucune position réelle n’est suivie.</p><span className="pill green" id="gpsSignal">Signal disponible</span><div className="data-row"><span>Précision estimée</span><b id="gpsAccuracy">± 8 m</b></div></article>
        <article className="detail-card"><h4>▤ Mémoire du trajet</h4><div className="big-number"><span id="gpsMemoryCount">{pts}</span> <small>points</small></div><p>Les points du parcours sont conservés dans la mémoire locale du prototype.</p><span className="pill green" id="gpsMemoryState">{S.gpsRecording ? "Enregistrement actif" : "Enregistrement en pause"}</span></article>
        <article className="detail-card"><h4>↶ Retour au départ</h4><p>Affiche le trajet mémorisé pour aider l'explorateur à retrouver un point connu. Le terrain doit toujours être vérifié.</p><button className="action" id="returnBtn2" onClick={actions.returnHome}>Afficher le trajet retour</button></article>
      </div>
      <article className="detail-card"><h4>◷ Historique du déplacement</h4><div className="timeline"><div className="timeline-item"><i className="timeline-dot"></i><div><b>Départ de l'expédition</b><p>Point de départ mémorisé</p></div><time>08:00</time></div><div className="timeline-item"><i className="timeline-dot"></i><div><b>Point de passage 1</b><p>Coordonnée ajoutée à la mémoire locale</p></div><time>08:32</time></div><div className="timeline-item"><i className="timeline-dot"></i><div><b>Position actuelle</b><p>Dernier point GPS enregistré</p></div><time>09:25</time></div></div></article>
    </section>
  );
}
