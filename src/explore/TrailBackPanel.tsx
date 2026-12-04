import { useGps, reliableHeading, enableCompass } from "../shared/gps/gps";
import { cardinal, formatDistance } from "../shared/geo";
import { toast } from "../shared/toast";
import type { Guidance } from "./trailBack";

/**
 * Direction display. The relative arrow is only drawn when a reliable heading exists
 * (receiver course while moving, or an absolute compass). Otherwise we say so.
 */
export function DirectionDial({ bearingTo }: { bearingTo: number | null }) {
  useGps();
  const heading = reliableHeading();
  if (bearingTo === null) return <div className="guide-dial"><div className="guide-unknown">Position inconnue</div></div>;
  if (heading === null) return <div className="guide-dial" title="Orientation inconnue"><div className="guide-unknown">Orientation inconnue<br />utilisez une boussole</div></div>;
  return <div className="guide-dial" title="Direction relative à votre orientation"><span className="guide-arrow" style={{ transform: `rotate(${bearingTo - heading}deg)` }}>↑</span></div>;
}

export function BearingText({ bearingTo }: { bearingTo: number | null }) {
  const gps = useGps();
  if (bearingTo === null) return null;
  return (
    <>
      <div className="data-row"><span>Cap à suivre (par rapport au nord)</span><b>{cardinal(bearingTo)} · {Math.round(bearingTo)}°</b></div>
      {reliableHeading() === null && gps.mode !== "demo" && (
        <div className="feature-actions"><button className="secondary" onClick={async () => toast((await enableCompass()) ? "Boussole activée si le capteur fournit un cap absolu." : "Boussole indisponible sur cet appareil.")}>🧭 Activer la boussole de l'appareil</button></div>
      )}
    </>
  );
}

export function TrailBackPanel({ g, onExit, name }: { g: Guidance; onExit: () => void; name: string }) {
  const total = g.state.route.length;
  return (
    <article className="feature-card" data-testid="trailback">
      <div className="panel-title"><h4>↶ TrailBack — retour au départ</h4><span className="pill gold">{name}</span></div>
      {g.arrived ? (
        <div className="recommendation" style={{ borderColor: "var(--green)" }}><strong style={{ color: "var(--green)" }}>Point de départ atteint</strong><p>Vous êtes dans le rayon du premier point enregistré. Vérifiez votre environnement.</p></div>
      ) : (
        <div className="guide">
          <DirectionDial bearingTo={g.bearingToNext} />
          <div>
            <span className="mini-label">Prochain point</span>
            <div className="guide-big" data-testid="dist-next">{formatDistance(g.distToNext)}</div>
            <span className="mini-label">Restant jusqu'au départ</span>
            <div className="guide-big" style={{ fontSize: 19, color: "var(--gold)" }} data-testid="dist-remaining">{formatDistance(g.remaining)}</div>
          </div>
        </div>
      )}
      <div className="progress-line"><span style={{ width: g.progress * 100 + "%" }}></span></div>
      <div className="data-row"><span>Point de passage</span><b data-testid="waypoint-idx">{Math.min(g.state.nextIdx + 1, total)} / {total}</b></div>
      <BearingText bearingTo={g.bearingToNext} />
      <div className="warn-box">⚠ TrailBack est une aide à la navigation, pas une garantie de retour en sécurité. Le terrain, les dunes et la précision GPS peuvent différer du trajet enregistré.</div>
      <div className="feature-actions"><button className="secondary" onClick={onExit} data-testid="exit-trailback">Quitter TrailBack</button></div>
    </article>
  );
}
